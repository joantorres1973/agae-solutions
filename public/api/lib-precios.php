<?php
/**
 * AGAE SOLUTIONS — Cálculo de precios en el SERVIDOR (fuente de verdad del cobro en Wompi).
 *
 * Réplica EXACTA de `calculateQuotePricing()` de `src/lib/pricing-calculator.ts` y de las reglas de
 * `src/lib/plan-rules.ts`. Si se cambia una tarifa allá, cambiarla aquí también (hay una prueba que compara
 * ambos cálculos). El navegador ya no decide cuánto se cobra: solo envía los parámetros del plan.
 */
declare(strict_types=1);

// Este archivo solo se incluye; quien lo incluye define AGAE_PRECIOS_LIB antes del require.
if (!defined('AGAE_PRECIOS_LIB')) {
    http_response_code(404);
    exit;
}

const PRECIO_HUELLA_CARBONO_MES = 180000;
/** Reactivación de una cuenta bloqueada por mora (mismo valor que usaba la pantalla de cuenta bloqueada). */
const PRECIO_REACTIVACION_CUENTA_COP = 142800;

const PRECIO_MODULOS_VALIDOS = ['SST', 'ENVIRONMENTAL', 'PESV', 'ISO_9001', 'ISO_14001', 'ISO_45001', 'HUELLA_CARBONO', 'TRANSVERSAL'];

const PRECIO_SISTEMAS_TERCERIZADOS = [
    'SST' => 0,
    'PESV' => 320000,
    'AMBIENTAL' => 300000,
    'ISO' => 420000,
];

function leerPreciosDinamicosServidor(): array
{
    $archivo = __DIR__ . '/data/precios_software.json';
    if (!file_exists($archivo)) {
        return [];
    }
    $raw = @file_get_contents($archivo);
    $decoded = @json_decode((string) $raw, true);
    return is_array($decoded) ? $decoded : [];
}

function precioBasePorModulo(int $w, int $r = 1): int
{
    $ov = leerPreciosDinamicosServidor();
    if ($w > 200) {
        return !empty($ov['granEmpresaMensual']) && (int) $ov['granEmpresaMensual'] > 0
            ? (int) $ov['granEmpresaMensual']
            : 750000;
    }
    if ($r >= 4 || $w > 50) {
        return !empty($ov['empresarialMensual']) && (int) $ov['empresarialMensual'] > 0
            ? (int) $ov['empresarialMensual']
            : 550000;
    }
    if ($w > 10) {
        return !empty($ov['pymeMensual']) && (int) $ov['pymeMensual'] > 0
            ? (int) $ov['pymeMensual']
            : 380000;
    }
    return !empty($ov['microMensual']) && (int) $ov['microMensual'] > 0
        ? (int) $ov['microMensual']
        : 250000;
}

function precioDescuentoMultiModulo(int $n): int
{
    if ($n >= 4) return 30;
    if ($n === 3) return 20;
    if ($n === 2) return 10;
    return 0;
}

function precioTramoTercerizacion(int $w, int $r): array
{
    if ($r >= 4 && $w > 50) {
        return ['requiereAsesor' => true, 'horas' => 64, 'tarifaHora' => 95000];
    }
    if ($r >= 4 || $w > 50) {
        return ['requiereAsesor' => false, 'horas' => 48, 'tarifaHora' => 85000];
    }
    if ($w > 10) {
        return ['requiereAsesor' => false, 'horas' => 32, 'tarifaHora' => 75000];
    }
    return ['requiereAsesor' => false, 'horas' => 24, 'tarifaHora' => 55000];
}

/** Módulos de gestión que cuentan para el tamaño del plan (réplica de countBillableModules). */
function precioContarModulosGestion(array $mods): int
{
    return count(array_filter($mods, fn ($m) => $m !== 'TRANSVERSAL' && $m !== 'HUELLA_CARBONO'));
}

/** Réplica de huellaCarbonoEnPlan(): [habilitada, incluidaSinCosto]. */
function precioHuellaEnPlan(array $mods): array
{
    if (in_array('ISO_14001', $mods, true)) return [true, true];
    if (in_array('ENVIRONMENTAL', $mods, true) && precioContarModulosGestion($mods) >= 2) return [true, true];
    if (in_array('HUELLA_CARBONO', $mods, true)) return [true, false];
    return [false, false];
}

/** Réplica de chargeableModules(). */
function precioModulosCobrables(array $mods): array
{
    $sinHuella = array_values(array_filter($mods, fn ($m) => $m !== 'HUELLA_CARBONO'));
    return precioHuellaEnPlan($sinHuella)[1] ? $sinHuella : $mods;
}

/**
 * Calcula el total a cobrar (con IVA) del ciclo elegido. Réplica de calculateQuotePricing().
 * Devuelve ['totalConIva' => int, 'requiereAsesor' => bool, 'netoCiclo' => int, 'iva' => int, ...].
 */
function calcularPrecioPlan(array $p): array
{
    $w = max(1, (int) ($p['trabajadores'] ?? 10) ?: 10);
    $r = min(5, max(1, (int) ($p['claseRiesgo'] ?? 1) ?: 1));
    $modalidad = ($p['modalidad'] ?? '') === 'SOFTWARE_TERCERIZACION' ? 'SOFTWARE_TERCERIZACION' : 'SOLO_SOFTWARE';
    $ciclo = strtoupper((string) ($p['ciclo'] ?? 'MENSUAL')) === 'ANUAL' ? 'ANUAL' : 'MENSUAL';

    $mods = array_values(array_filter(
        is_array($p['modulos'] ?? null) ? $p['modulos'] : ['SST'],
        fn ($m) => in_array($m, PRECIO_MODULOS_VALIDOS, true)
    ));
    if (!$mods) $mods = ['SST'];
    $sistemas = array_values(array_filter(
        is_array($p['sistemasTercerizados'] ?? null) ? $p['sistemasTercerizados'] : ['SST'],
        fn ($s) => is_string($s) && array_key_exists($s, PRECIO_SISTEMAS_TERCERIZADOS)
    ));

    // 1. Solo software
    $base = precioBasePorModulo($w, $r);
    [$huellaHabilitada, $huellaSinCosto] = precioHuellaEnPlan($mods);
    $huellaCosto = ($huellaHabilitada && !$huellaSinCosto) ? PRECIO_HUELLA_CARBONO_MES : 0;
    $cobrables = array_values(array_filter(precioModulosCobrables($mods), fn ($m) => $m !== 'HUELLA_CARBONO'));
    $nModulos = max(1, count($cobrables));
    $descPct = precioDescuentoMultiModulo($nModulos);
    $subtotalSoftware = ($nModulos * $base) + $huellaCosto;
    $descCop = (int) round(($nModulos * $base) * ($descPct / 100));
    $soloSoftwareNeto = $subtotalSoftware - $descCop;

    // 2. Tercerización
    $tramo = precioTramoTercerizacion($w, $r);
    $extra = 0;
    if ($modalidad === 'SOFTWARE_TERCERIZACION') {
        foreach ($sistemas as $s) {
            if ($s !== 'SST') $extra += PRECIO_SISTEMAS_TERCERIZADOS[$s];
        }
    }
    $tercerizacionNeto = ($tramo['horas'] * $tramo['tarifaHora']) + $extra;

    $mensualNeto = $modalidad === 'SOFTWARE_TERCERIZACION' ? $tercerizacionNeto : $soloSoftwareNeto;

    // 3. Ciclo (anual anticipado con 20 % de descuento)
    $netoCiclo = $mensualNeto;
    if ($ciclo === 'ANUAL') {
        $anio = $mensualNeto * 12;
        $netoCiclo = $anio - (int) round($anio * 0.2);
    }

    // 4. IVA 19 %
    $iva = (int) round($netoCiclo * 0.19);

    return [
        'trabajadores' => $w,
        'claseRiesgo' => $r,
        'modalidad' => $modalidad,
        'ciclo' => $ciclo,
        'modulos' => $mods,
        'sistemasTercerizados' => $sistemas,
        'requiereAsesor' => $tramo['requiereAsesor'],
        'netoCiclo' => $netoCiclo,
        'iva' => $iva,
        'totalConIva' => $netoCiclo + $iva,
    ];
}

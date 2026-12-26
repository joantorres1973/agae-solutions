<?php
/**
 * AGAE SOLUTIONS — Sincronización de Reportes QR en Tiempo Real (Aislado por Empresa/Tenant)
 * Conecta el reporte público escaneado desde el celular en campo con la plataforma central en DonWeb.
 *
 * Acciones:
 *   GET  ?accion=listar&tenant=xxx   -> Devuelve la lista de reportes QR de la empresa
 *   POST ?accion=guardar&tenant=xxx  -> Recibe { report, tenantId } desde el celular y lo guarda
 */
declare(strict_types=1);

@ini_set('memory_limit', '256M');
@ini_set('max_execution_time', '60');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');

$origen = $_SERVER['HTTP_ORIGIN'] ?? '';
$origenesPermitidos = [
    'https://agaesolutions.com',
    'https://www.agaesolutions.com',
    'http://localhost:3000',
    'http://127.0.0.1:3000'
];
if (in_array($origen, $origenesPermitidos, true)) {
    header("Access-Control-Allow-Origin: $origen");
    header('Access-Control-Allow-Credentials: true');
} else {
    header('Access-Control-Allow-Origin: https://agaesolutions.com');
}
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Tenant-Id, X-Auth-Token, X-Admin-Token');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

function responder(int $codigo, array $datos): void
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function normalizarTenant(string $raw): string
{
    $clean = strtolower(preg_replace('/[^a-zA-Z0-9_-]/', '', $raw) ?? '');
    return $clean !== '' ? substr($clean, 0, 64) : 'default';
}

/** Conserva como máximo $max registros POR EMPRESA (los más recientes primero). */
function recortarPorTenant(array $items, int $max): array
{
    $cuenta = [];
    $salida = [];
    foreach ($items as $it) {
        if (!is_array($it)) continue;
        $t = normalizarTenant((string) ($it['tenantId'] ?? 'default'));
        $cuenta[$t] = ($cuenta[$t] ?? 0) + 1;
        if ($cuenta[$t] <= $max) $salida[] = $it;
    }
    return $salida;
}

$archivoPrincipal = __DIR__ . '/data-reportes.php';
$archivoFallback = sys_get_temp_dir() . '/agae_reportes_data.json';

function leerReportes(string $principal, string $fallback): array
{
    foreach ([$principal, $fallback] as $ruta) {
        if (!is_file($ruta)) continue;
        $contenido = (string) @file_get_contents($ruta);
        if ($contenido === '') continue;

        $inicioJson = strpos($contenido, '{');
        if ($inicioJson !== false) {
            $json = substr($contenido, $inicioJson);
            $datos = json_decode($json, true);
            if (is_array($datos['reports'] ?? null)) {
                return $datos['reports'];
            }
        }
    }
    return [];
}

function guardarReportes(array $reports, string $principal, string $fallback): bool
{
    $datos = [
        'reports' => recortarPorTenant($reports, 2000),
        'ultimaActualizacion' => date('c')
    ];
    $json = json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    if ($json === false) {
        return false;
    }

    $cabecera = "<?php http_response_code(404); exit; ?>\n";
    $guardado = moduloEscribirAtomico($principal, $cabecera . $json);

    if ($guardado === false) {
        $guardado = @file_put_contents($fallback, $json);
    }

    return $guardado !== false;
}

define('AGAE_MODULOS_LIB', true);
require_once __DIR__ . '/lib-modulos.php';
$ctx = moduloContextoAcceso();

$accion = $_GET['accion'] ?? 'listar';
$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$tenantQuery = normalizarTenant((string) ($_GET['tenant'] ?? ($_SERVER['HTTP_X_TENANT_ID'] ?? 'default')));
$empresaQuery = normalizarTenant((string) ($_GET['empresa'] ?? ''));

// 0. Obtener sedes públicas de la empresa para el formulario móvil /reporte-qr
if ($accion === 'sedes' && $metodo === 'GET') {
    if (!defined('AGAE_TENANT_LIB')) {
        define('AGAE_TENANT_LIB', true);
    }
    require_once __DIR__ . '/lib-estado-tenants.php';

    $nitDigits = preg_replace('/[^0-9]/', '', $tenantQuery) ?? '';
    $candidatos = array_values(array_unique(array_filter([$tenantQuery, $nitDigits])));
    $estado = null;
    foreach ($candidatos as $cand) {
        $leido = leerEstadoTenant($cand);
        if (is_array($leido) && !empty($leido)) {
            $estado = $leido;
            break;
        }
    }

    $sedes = [];
    $companyName = '';
    if (is_array($estado)) {
        $org = is_array($estado['organization'] ?? null) ? $estado['organization'] : [];
        $char = is_array($estado['characterization'] ?? null) ? $estado['characterization'] : [];
        $companyName = trim((string) ($org['name'] ?? ($char['identification']['razonSocial'] ?? '')));

        $rawSites = is_array($org['sites'] ?? null)
            ? $org['sites']
            : (is_array($char['sites'] ?? null) ? $char['sites'] : []);
        foreach ($rawSites as $site) {
            if (is_array($site)) {
                $n = trim((string) ($site['name'] ?? ($site['nombre'] ?? '')));
                if ($n !== '' && !in_array($n, $sedes, true)) {
                    $sedes[] = $n;
                }
            }
        }
    }

    responder(200, [
        'ok' => true,
        'companyName' => $companyName,
        'sedes' => $sedes
    ]);
}

$reports = leerReportes($archivoPrincipal, $archivoFallback);

// 1. Listar reportes: solo la empresa dueña (o el Super-Admin). Antes, con tenant=default se veían
//    los reportes de TODAS las empresas.
if ($accion === 'listar') {
    moduloExigirSesion($ctx);
    $filtrados = array_values(array_filter($reports, function ($r) use ($ctx, $tenantQuery): bool {
        if (!is_array($r)) return false;
        $repTenant = normalizarTenant((string) ($r['tenantId'] ?? 'default'));
        if ($ctx['admin']) {
            return $tenantQuery === 'default' || $repTenant === $tenantQuery;
        }
        return moduloTenantPermitido($ctx, $repTenant);
    }));

    responder(200, [
        'ok' => true,
        'reports' => $filtrados,
        'total' => count($filtrados)
    ]);
}

// 2. Guardar reporte desde el celular (público). Un formulario público solo CREA reportes:
//    no puede reemplazar uno existente (ni de otra empresa). La empresa dueña sí puede actualizarlo.
if ($accion === 'guardar' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $nuevoReporte = is_array($cuerpo) ? ($cuerpo['report'] ?? null) : null;

    if (!is_array($nuevoReporte) || empty($nuevoReporte['id'])) {
        responder(400, ['ok' => false, 'error' => 'Reporte inválido']);
    }

    $tenantBody = normalizarTenant((string) ($cuerpo['tenantId'] ?? ($nuevoReporte['tenantId'] ?? $tenantQuery)));
    $nuevoReporte['tenantId'] = $tenantBody;

    $bloqueo = moduloBloquear($archivoPrincipal);
    if ($bloqueo === null) {
        responder(503, ['ok' => false, 'error' => 'El servidor está ocupado guardando otro envío. Intenta de nuevo en unos segundos.']);
    }
    $reports = leerReportes($archivoPrincipal, $archivoFallback);

    $indice = -1;
    foreach ($reports as $i => $r) {
        if (is_array($r) && (string) ($r['id'] ?? '') === (string) $nuevoReporte['id']) {
            $indice = $i;
            break;
        }
    }

    if ($indice >= 0) {
        $tenantExistente = normalizarTenant((string) ($reports[$indice]['tenantId'] ?? 'default'));
        if (!moduloTenantPermitido($ctx, $tenantExistente)) {
            moduloLiberar($bloqueo);
            responder(200, ['ok' => true, 'duplicado' => true, 'mensaje' => 'El reporte ya estaba registrado.']);
        }
        $reports[$indice] = $nuevoReporte;
    } else {
        array_unshift($reports, $nuevoReporte);
    }

    $exito = guardarReportes($reports, $archivoPrincipal, $archivoFallback);
    moduloLiberar($bloqueo);

    responder($exito ? 200 : 500, [
        'ok' => $exito,
        'mensaje' => $exito ? 'Reporte guardado y sincronizado con éxito' : 'No se pudo guardar el reporte en el servidor.',
        'report' => $nuevoReporte
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no permitida']);

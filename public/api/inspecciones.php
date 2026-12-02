<?php
/**
 * AGAE SOLUTIONS — Sincronización de Inspecciones Técnicas en Tiempo Real (Aislado por Empresa/Tenant)
 * Permite comunicar el celular (ejecución en campo) con la plataforma web central en DonWeb.
 *
 * Acciones:
 *   GET  ?accion=listar              -> Devuelve inspecciones y hallazgos sincronizados
 *   GET  ?accion=obtener&id=xxx      -> Devuelve un registro específico por ID o código
 *   POST ?accion=guardar             -> Recibe { record, findings } desde el celular y actualiza el estado
 *   POST ?accion=programar           -> Recibe { record } programado desde la PC para que el celular lo lea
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

$archivoPrincipal = __DIR__ . '/data-inspecciones.php';
$archivoFallback = sys_get_temp_dir() . '/agae_inspecciones_data.json';

function leerDatos(string $principal, string $fallback): array
{
    foreach ([$principal, $fallback] as $ruta) {
        if (!is_file($ruta)) continue;
        $contenido = (string) @file_get_contents($ruta);
        if ($contenido === '') continue;

        $inicioJson = strpos($contenido, '{');
        if ($inicioJson !== false) {
            $json = substr($contenido, $inicioJson);
            $datos = json_decode($json, true);
            if (is_array($datos)) {
                return $datos;
            }
        }
    }

    return ['records' => [], 'findings' => [], 'ultimaActualizacion' => null];
}

function guardarDatos(array $datos, string $principal, string $fallback): bool
{
    $datos['ultimaActualizacion'] = date('c');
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

$datosActuales = leerDatos($archivoPrincipal, $archivoFallback);
$records = is_array($datosActuales['records'] ?? null) ? $datosActuales['records'] : [];
$findings = is_array($datosActuales['findings'] ?? null) ? $datosActuales['findings'] : [];

$soloAdmin = $ctx['admin'] && $ctx['sesion'] === null;
$puedeVer = function (array $item) use ($ctx, $tenantQuery, $soloAdmin): bool {
    $t = normalizarTenant((string) ($item['tenantId'] ?? 'default'));
    if ($soloAdmin) {
        return $tenantQuery === 'default' || $t === $tenantQuery;
    }
    return moduloTenantPermitido($ctx, $t);
};

// 1. Listar inspecciones y hallazgos: solo la empresa dueña (o el Super-Admin)
if ($accion === 'listar') {
    moduloExigirSesion($ctx);
    $recordsFiltrados = array_values(array_filter($records, fn ($r) => is_array($r) && $puedeVer($r)));
    $findingsFiltrados = array_values(array_filter($findings, fn ($f) => is_array($f) && $puedeVer($f)));

    responder(200, [
        'ok' => true,
        'records' => $recordsFiltrados,
        'findings' => $findingsFiltrados,
        'ultimaActualizacion' => $datosActuales['ultimaActualizacion'] ?? null
    ]);
}

// 2. Obtener una inspección (el celular la abre desde el enlace/QR, que incluye la empresa).
//    Sin sesión solo se entrega si el registro es de la empresa indicada en el enlace.
if ($accion === 'obtener') {
    $id = trim((string) ($_GET['id'] ?? ''));
    if ($id === '') {
        responder(400, ['ok' => false, 'error' => 'Falta el parámetro id']);
    }

    $encontrado = null;
    foreach ($records as $r) {
        if (!is_array($r) || (($r['id'] ?? '') !== $id && ($r['code'] ?? '') !== $id)) continue;
        $t = normalizarTenant((string) ($r['tenantId'] ?? 'default'));
        if ($t === $tenantQuery || moduloTenantPermitido($ctx, $t)) {
            $encontrado = $r;
            break;
        }
    }

    if ($encontrado !== null) {
        responder(200, ['ok' => true, 'record' => $encontrado]);
    } else {
        responder(404, ['ok' => false, 'error' => 'Inspección no encontrada en el servidor']);
    }
}

// 3. Programar inspección desde la PC (requiere la sesión de la empresa)
if ($accion === 'programar' && $metodo === 'POST') {
    moduloExigirSesion($ctx);
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $nuevoRecord = is_array($cuerpo) ? ($cuerpo['record'] ?? null) : null;

    if (!is_array($nuevoRecord) || empty($nuevoRecord['id'])) {
        responder(400, ['ok' => false, 'error' => 'Formato de registro de inspección inválido']);
    }

    $tenantBody = normalizarTenant((string) ($cuerpo['tenantId'] ?? ($nuevoRecord['tenantId'] ?? $tenantQuery)));
    if (!moduloTenantPermitido($ctx, $tenantBody)) {
        $tenantBody = moduloTenantPrincipal($ctx, $tenantBody);
    }
    $nuevoRecord['tenantId'] = $tenantBody;

    $bloqueo = moduloBloquear($archivoPrincipal);
    if ($bloqueo === null) {
        responder(503, ['ok' => false, 'error' => 'El servidor está ocupado guardando otro envío. Intenta de nuevo en unos segundos.']);
    }
    $datosActuales = leerDatos($archivoPrincipal, $archivoFallback);
    $records = is_array($datosActuales['records'] ?? null) ? $datosActuales['records'] : [];

    $indice = -1;
    foreach ($records as $i => $r) {
        if (is_array($r) && normalizarTenant((string) ($r['tenantId'] ?? 'default')) === $tenantBody
            && (string) ($r['id'] ?? '') === (string) $nuevoRecord['id']) {
            $indice = $i;
            break;
        }
    }

    if ($indice >= 0) {
        $records[$indice] = $nuevoRecord;
    } else {
        array_unshift($records, $nuevoRecord);
    }

    $datosActuales['records'] = recortarPorTenant($records, 2000);
    $exito = guardarDatos($datosActuales, $archivoPrincipal, $archivoFallback);
    moduloLiberar($bloqueo);

    responder($exito ? 200 : 500, ['ok' => $exito, 'record' => $nuevoRecord]);
}

// 4. Guardar inspección completada desde el celular (público). Puede completar una inspección
//    programada de su empresa, pero no reemplazar una ya REALIZADA ni tocar registros de otra empresa.
if ($accion === 'guardar' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $recordCompletado = is_array($cuerpo) ? ($cuerpo['record'] ?? null) : null;
    $nuevosHallazgos = is_array($cuerpo) ? ($cuerpo['findings'] ?? []) : [];

    if (!is_array($recordCompletado) || empty($recordCompletado['id'])) {
        responder(400, ['ok' => false, 'error' => 'Registro de inspección completado inválido']);
    }

    $tenantBody = normalizarTenant((string) ($cuerpo['tenantId'] ?? ($recordCompletado['tenantId'] ?? $tenantQuery)));
    $recordCompletado['tenantId'] = $tenantBody;

    $bloqueo = moduloBloquear($archivoPrincipal);
    if ($bloqueo === null) {
        responder(503, ['ok' => false, 'error' => 'El servidor está ocupado guardando otro envío. Intenta de nuevo en unos segundos.']);
    }
    $datosActuales = leerDatos($archivoPrincipal, $archivoFallback);
    $records = is_array($datosActuales['records'] ?? null) ? $datosActuales['records'] : [];
    $findings = is_array($datosActuales['findings'] ?? null) ? $datosActuales['findings'] : [];

    $indice = -1;
    foreach ($records as $i => $r) {
        if (!is_array($r) || normalizarTenant((string) ($r['tenantId'] ?? 'default')) !== $tenantBody) continue;
        if ((string) ($r['id'] ?? '') === (string) $recordCompletado['id']
            || (!empty($recordCompletado['code']) && ($r['code'] ?? '') === $recordCompletado['code'])) {
            $indice = $i;
            break;
        }
    }

    if ($indice >= 0) {
        $yaRealizada = ($records[$indice]['status'] ?? '') === 'REALIZADA';
        if ($yaRealizada && !moduloTenantPermitido($ctx, $tenantBody)) {
            moduloLiberar($bloqueo);
            responder(200, ['ok' => true, 'duplicado' => true, 'mensaje' => 'La inspección ya estaba registrada como realizada.']);
        }
        $records[$indice] = $recordCompletado;
    } else {
        array_unshift($records, $recordCompletado);
    }

    $agregados = 0;
    if (is_array($nuevosHallazgos) && count($nuevosHallazgos) > 0) {
        // Códigos existentes POR EMPRESA (antes, el hallazgo HAL-001 de una empresa bloqueaba el de otra)
        $codigosExistentes = [];
        foreach ($findings as $fx) {
            if (is_array($fx) && !empty($fx['code']) && normalizarTenant((string) ($fx['tenantId'] ?? 'default')) === $tenantBody) {
                $codigosExistentes[(string) $fx['code']] = true;
            }
        }
        foreach ($nuevosHallazgos as $nh) {
            if (is_array($nh) && !empty($nh['code']) && !isset($codigosExistentes[(string) $nh['code']])) {
                $nh['tenantId'] = $tenantBody;
                array_unshift($findings, $nh);
                $codigosExistentes[(string) $nh['code']] = true;
                $agregados++;
            }
        }
    }

    $datosActuales['records'] = recortarPorTenant($records, 2000);
    $datosActuales['findings'] = recortarPorTenant($findings, 2000);
    $exito = guardarDatos($datosActuales, $archivoPrincipal, $archivoFallback);
    moduloLiberar($bloqueo);

    responder($exito ? 200 : 500, [
        'ok' => $exito,
        'mensaje' => $exito ? 'Inspección sincronizada exitosamente con la plataforma central' : 'No se pudo guardar la inspección en el servidor.',
        'record' => $recordCompletado,
        'findingsCount' => $agregados
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no reconocida o método incorrecto']);

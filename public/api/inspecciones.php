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
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Tenant-Id');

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
    $guardado = @file_put_contents($principal, $cabecera . $json);

    if ($guardado === false) {
        $guardado = @file_put_contents($fallback, $json);
    }

    return $guardado !== false;
}

$accion = $_GET['accion'] ?? 'listar';
$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$tenantQuery = normalizarTenant((string) ($_GET['tenant'] ?? ($_SERVER['HTTP_X_TENANT_ID'] ?? 'default')));

$datosActuales = leerDatos($archivoPrincipal, $archivoFallback);
$records = is_array($datosActuales['records'] ?? null) ? $datosActuales['records'] : [];
$findings = is_array($datosActuales['findings'] ?? null) ? $datosActuales['findings'] : [];

// 1. Listar todas las inspecciones sincronizadas (filtradas por tenant si se especifica)
if ($accion === 'listar') {
    $recordsFiltrados = array_values(array_filter($records, function ($r) use ($tenantQuery): bool {
        if (!is_array($r)) return false;
        $recTenant = normalizarTenant((string) ($r['tenantId'] ?? 'default'));
        if ($tenantQuery !== 'default' && $recTenant !== 'default' && $recTenant !== $tenantQuery) {
            return false;
        }
        return true;
    }));

    $findingsFiltrados = array_values(array_filter($findings, function ($f) use ($tenantQuery): bool {
        if (!is_array($f)) return false;
        $fTenant = normalizarTenant((string) ($f['tenantId'] ?? 'default'));
        if ($tenantQuery !== 'default' && $fTenant !== 'default' && $fTenant !== $tenantQuery) {
            return false;
        }
        return true;
    }));

    responder(200, [
        'ok' => true,
        'records' => $recordsFiltrados,
        'findings' => $findingsFiltrados,
        'ultimaActualizacion' => $datosActuales['ultimaActualizacion'] ?? null
    ]);
}

// 2. Obtener una inspección específica
if ($accion === 'obtener') {
    $id = trim((string) ($_GET['id'] ?? ''));
    if ($id === '') {
        responder(400, ['ok' => false, 'error' => 'Falta el parámetro id']);
    }

    $encontrado = null;
    foreach ($records as $r) {
        if (($r['id'] ?? '') === $id || ($r['code'] ?? '') === $id) {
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

// 3. Programar inspección desde PC (para que el celular la encuentre)
if ($accion === 'programar' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $nuevoRecord = $cuerpo['record'] ?? null;

    if (!is_array($nuevoRecord) || empty($nuevoRecord['id'])) {
        responder(400, ['ok' => false, 'error' => 'Formato de registro de inspección inválido']);
    }

    $tenantBody = normalizarTenant((string) ($cuerpo['tenantId'] ?? ($nuevoRecord['tenantId'] ?? $tenantQuery)));
    $nuevoRecord['tenantId'] = $tenantBody;

    $indice = -1;
    foreach ($records as $i => $r) {
        if (($r['id'] ?? '') === $nuevoRecord['id'] || ($r['code'] ?? '') === ($nuevoRecord['code'] ?? '')) {
            $indice = $i;
            break;
        }
    }

    if ($indice >= 0) {
        $records[$indice] = $nuevoRecord;
    } else {
        array_unshift($records, $nuevoRecord);
    }

    $datosActuales['records'] = array_slice($records, 0, 2000);
    $exito = guardarDatos($datosActuales, $archivoPrincipal, $archivoFallback);

    responder(200, ['ok' => $exito, 'record' => $nuevoRecord]);
}

// 4. Guardar inspección completada desde celular
if ($accion === 'guardar' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $recordCompletado = $cuerpo['record'] ?? null;
    $nuevosHallazgos = $cuerpo['findings'] ?? [];

    if (!is_array($recordCompletado) || empty($recordCompletado['id'])) {
        responder(400, ['ok' => false, 'error' => 'Registro de inspección completado inválido']);
    }

    $tenantBody = normalizarTenant((string) ($cuerpo['tenantId'] ?? ($recordCompletado['tenantId'] ?? $tenantQuery)));
    $recordCompletado['tenantId'] = $tenantBody;

    $indice = -1;
    foreach ($records as $i => $r) {
        if (($r['id'] ?? '') === $recordCompletado['id'] || ($r['code'] ?? '') === ($recordCompletado['code'] ?? '')) {
            $indice = $i;
            break;
        }
    }

    if ($indice >= 0) {
        $records[$indice] = $recordCompletado;
    } else {
        array_unshift($records, $recordCompletado);
    }

    if (is_array($nuevosHallazgos) && count($nuevosHallazgos) > 0) {
        $codigosExistentes = [];
        foreach ($findings as $f) {
            if (!empty($f['code'])) {
                $codigosExistentes[$f['code']] = true;
            }
        }

        foreach ($nuevosHallazgos as $nh) {
            if (is_array($nh) && !empty($nh['code']) && !isset($codigosExistentes[$nh['code']])) {
                $nh['tenantId'] = $tenantBody;
                array_unshift($findings, $nh);
                $codigosExistentes[$nh['code']] = true;
            }
        }
    }

    $datosActuales['records'] = array_slice($records, 0, 2000);
    $datosActuales['findings'] = array_slice($findings, 0, 2000);
    $exito = guardarDatos($datosActuales, $archivoPrincipal, $archivoFallback);

    responder(200, [
        'ok' => $exito,
        'mensaje' => 'Inspección sincronizada exitosamente con la plataforma central',
        'record' => $recordCompletado,
        'findingsCount' => count($nuevosHallazgos)
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no reconocida o método incorrecto']);

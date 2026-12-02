<?php
/**
 * AGAE SOLUTIONS — Sincronización de Encuestas de Eficacia SST en Tiempo Real (Estándar 2.5.1)
 * Conecta las respuestas enviadas desde celulares y enlaces públicos con la plataforma central en DonWeb.
 *
 * Acciones:
 *   GET  ?accion=listar              -> Devuelve la lista de respuestas y preguntas sincronizadas
 *   POST ?accion=guardar             -> Recibe { response } desde el celular/web y la guarda
 *   POST ?accion=guardar_preguntas   -> Recibe { questions } actualizadas por el líder SST
 *   POST ?accion=limpiar             -> Limpia respuestas de prueba para iniciar recolección real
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

$archivoPrincipal = __DIR__ . '/data-encuestas.php';
$archivoFallback = sys_get_temp_dir() . '/agae_encuestas_data.json';

function leerEncuestas(string $principal, string $fallback): array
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

    return [
        'responses' => [],
        'questions' => [],
        'ultimaActualizacion' => null
    ];
}

function guardarEncuestas(array $datos, string $principal, string $fallback): bool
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
$datosActuales = leerEncuestas($archivoPrincipal, $archivoFallback);
$responses = is_array($datosActuales['responses'] ?? null) ? $datosActuales['responses'] : [];
$questions = is_array($datosActuales['questions'] ?? null) ? $datosActuales['questions'] : [];

/** Preguntas de una empresa (antes eran globales: una empresa reemplazaba las de todas). */
function preguntasDeTenant(array $datos, string $tenant): array
{
    $porTenant = is_array($datos['questionsPorTenant'] ?? null) ? $datos['questionsPorTenant'] : [];
    if (isset($porTenant[$tenant]) && is_array($porTenant[$tenant])) {
        return $porTenant[$tenant];
    }
    // Compatibilidad: preguntas globales guardadas antes del cambio
    return is_array($datos['questions'] ?? null) ? $datos['questions'] : [];
}

// 1. Listar. Sin sesión (página pública de la encuesta) solo se entregan las PREGUNTAS de la empresa;
//    las respuestas de los trabajadores solo las ve la empresa dueña o el Super-Admin.
if ($accion === 'listar') {
    $conAcceso = $ctx['admin'] || $ctx['sesion'] !== null;
    $tenantPreguntas = ($ctx['sesion'] !== null && !$ctx['admin']) ? moduloTenantPrincipal($ctx, $tenantQuery) : $tenantQuery;

    $filtradas = !$conAcceso ? [] : array_values(array_filter($responses, function ($r) use ($ctx, $tenantQuery): bool {
        if (!is_array($r)) return false;
        $respTenant = normalizarTenant((string) ($r['tenantId'] ?? 'default'));
        if ($ctx['admin']) {
            return $tenantQuery === 'default' || $respTenant === $tenantQuery;
        }
        return moduloTenantPermitido($ctx, $respTenant);
    }));

    responder(200, [
        'ok' => true,
        'responses' => $filtradas,
        'questions' => preguntasDeTenant($datosActuales, $tenantPreguntas),
        'total' => count($filtradas),
        'ultimaActualizacion' => $conAcceso ? ($datosActuales['ultimaActualizacion'] ?? null) : null
    ]);
}

// 2. Guardar una respuesta enviada desde el celular o web (público: solo crea, no reemplaza)
if ($accion === 'guardar' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $nueva = is_array($cuerpo) ? ($cuerpo['response'] ?? null) : null;

    if (!is_array($nueva) || empty($nueva['workerDocument']) || empty($nueva['answers'])) {
        responder(400, ['ok' => false, 'error' => 'Datos de encuesta incompletos o inválidos']);
    }

    $tenantBody = normalizarTenant((string) ($cuerpo['tenantId'] ?? ($nueva['tenantId'] ?? $tenantQuery)));
    $nueva['tenantId'] = $tenantBody;

    if (empty($nueva['id'])) {
        $nueva['id'] = 'R-' . round(microtime(true) * 1000);
    }
    if (empty($nueva['submittedAt'])) {
        $nueva['submittedAt'] = date('Y-m-d');
    }

    $bloqueo = moduloBloquear($archivoPrincipal);
    if ($bloqueo === null) {
        responder(503, ['ok' => false, 'error' => 'El servidor está ocupado guardando otro envío. Intenta de nuevo en unos segundos.']);
    }
    $datosActuales = leerEncuestas($archivoPrincipal, $archivoFallback);
    $responses = is_array($datosActuales['responses'] ?? null) ? $datosActuales['responses'] : [];

    $indice = -1;
    foreach ($responses as $i => $r) {
        if (!is_array($r) || normalizarTenant((string) ($r['tenantId'] ?? 'default')) !== $tenantBody) continue;
        if (
            (string) ($r['id'] ?? '') === (string) $nueva['id'] ||
            (($r['workerDocument'] ?? '') === $nueva['workerDocument'] && ($r['submittedAt'] ?? '') === $nueva['submittedAt'])
        ) {
            $indice = $i;
            break;
        }
    }

    if ($indice >= 0) {
        if (!moduloTenantPermitido($ctx, $tenantBody)) {
            moduloLiberar($bloqueo);
            responder(200, ['ok' => true, 'duplicado' => true, 'mensaje' => 'La respuesta ya estaba registrada.']);
        }
        $responses[$indice] = $nueva;
    } else {
        array_unshift($responses, $nueva);
    }

    $datosActuales['responses'] = recortarPorTenant($responses, 5000);
    $exito = guardarEncuestas($datosActuales, $archivoPrincipal, $archivoFallback);
    moduloLiberar($bloqueo);

    responder($exito ? 200 : 500, [
        'ok' => $exito,
        'mensaje' => $exito ? 'Respuesta de encuesta guardada y sincronizada con éxito' : 'No se pudo guardar la respuesta en el servidor.',
        'response' => $nueva
    ]);
}

// 3. Guardar las preguntas de la empresa de la sesión
if ($accion === 'guardar_preguntas' && $metodo === 'POST') {
    moduloExigirSesion($ctx);
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $nuevasPreguntas = is_array($cuerpo) ? ($cuerpo['questions'] ?? null) : null;

    if (!is_array($nuevasPreguntas)) {
        responder(400, ['ok' => false, 'error' => 'Lista de preguntas inválida']);
    }
    $tenantDestino = $ctx['sesion'] !== null ? moduloTenantPrincipal($ctx) : $tenantQuery;
    if ($tenantDestino === 'default') {
        responder(400, ['ok' => false, 'error' => 'Indica la empresa (tenant).']);
    }

    $bloqueo = moduloBloquear($archivoPrincipal);
    if ($bloqueo === null) {
        responder(503, ['ok' => false, 'error' => 'El servidor está ocupado guardando otro envío. Intenta de nuevo en unos segundos.']);
    }
    $datosActuales = leerEncuestas($archivoPrincipal, $archivoFallback);
    if (!is_array($datosActuales['questionsPorTenant'] ?? null)) {
        $datosActuales['questionsPorTenant'] = [];
    }
    $datosActuales['questionsPorTenant'][$tenantDestino] = array_values($nuevasPreguntas);
    $exito = guardarEncuestas($datosActuales, $archivoPrincipal, $archivoFallback);
    moduloLiberar($bloqueo);

    responder($exito ? 200 : 500, [
        'ok' => $exito,
        'mensaje' => 'Preguntas guardadas con éxito',
        'questions' => $nuevasPreguntas
    ]);
}

// 4. Limpiar respuestas de prueba: solo las de la propia empresa (antes, sin tenant se borraban TODAS)
if ($accion === 'limpiar' && $metodo === 'POST') {
    moduloExigirSesion($ctx);
    if ($ctx['admin'] && $ctx['sesion'] === null && $tenantQuery === 'default') {
        responder(400, ['ok' => false, 'error' => 'Indica la empresa (tenant) a limpiar.']);
    }

    $bloqueo = moduloBloquear($archivoPrincipal);
    if ($bloqueo === null) {
        responder(503, ['ok' => false, 'error' => 'El servidor está ocupado guardando otro envío. Intenta de nuevo en unos segundos.']);
    }
    $datosActuales = leerEncuestas($archivoPrincipal, $archivoFallback);
    $responses = is_array($datosActuales['responses'] ?? null) ? $datosActuales['responses'] : [];
    $datosActuales['responses'] = array_values(array_filter($responses, function ($r) use ($ctx, $tenantQuery): bool {
        $t = normalizarTenant((string) (is_array($r) ? ($r['tenantId'] ?? 'default') : 'default'));
        $borrar = ($ctx['admin'] && $ctx['sesion'] === null) ? $t === $tenantQuery : moduloTenantPermitido($ctx, $t);
        return !$borrar;
    }));
    $exito = guardarEncuestas($datosActuales, $archivoPrincipal, $archivoFallback);
    moduloLiberar($bloqueo);

    responder($exito ? 200 : 500, [
        'ok' => $exito,
        'mensaje' => 'Respuestas de prueba eliminadas. El consolidado iniciará desde 0 con trabajadores reales.',
        'responses' => [],
        'total' => 0
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no permitida']);

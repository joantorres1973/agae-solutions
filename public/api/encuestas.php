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
    $guardado = @file_put_contents($principal, $cabecera . $json);

    if ($guardado === false) {
        $guardado = @file_put_contents($fallback, $json);
    }

    return $guardado !== false;
}

$accion = $_GET['accion'] ?? 'listar';
$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$tenantQuery = normalizarTenant((string) ($_GET['tenant'] ?? ($_SERVER['HTTP_X_TENANT_ID'] ?? 'default')));
$datosActuales = leerEncuestas($archivoPrincipal, $archivoFallback);
$responses = is_array($datosActuales['responses'] ?? null) ? $datosActuales['responses'] : [];
$questions = is_array($datosActuales['questions'] ?? null) ? $datosActuales['questions'] : [];

// 1. Listar respuestas y preguntas
if ($accion === 'listar') {
    $filtradas = array_values(array_filter($responses, function ($r) use ($tenantQuery): bool {
        if (!is_array($r)) return false;
        $respTenant = normalizarTenant((string) ($r['tenantId'] ?? 'default'));
        if ($tenantQuery !== 'default' && $respTenant !== 'default' && $respTenant !== $tenantQuery) {
            return false;
        }
        return true;
    }));

    responder(200, [
        'ok' => true,
        'responses' => $filtradas,
        'questions' => $questions,
        'total' => count($filtradas),
        'ultimaActualizacion' => $datosActuales['ultimaActualizacion'] ?? null
    ]);
}

// 2. Guardar una respuesta enviada desde el celular o web
if ($accion === 'guardar' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $nueva = $cuerpo['response'] ?? null;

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

    $indice = -1;
    foreach ($responses as $i => $r) {
        if (($r['id'] ?? '') === $nueva['id']) {
            $indice = $i;
            break;
        }
        if (
            !empty($nueva['workerDocument']) &&
            ($r['workerDocument'] ?? '') === $nueva['workerDocument'] &&
            ($r['submittedAt'] ?? '') === $nueva['submittedAt'] &&
            normalizarTenant((string) ($r['tenantId'] ?? 'default')) === $tenantBody
        ) {
            $indice = $i;
            break;
        }
    }

    if ($indice >= 0) {
        $responses[$indice] = $nueva;
    } else {
        array_unshift($responses, $nueva);
    }

    $datosActuales['responses'] = array_slice($responses, 0, 5000);
    $exito = guardarEncuestas($datosActuales, $archivoPrincipal, $archivoFallback);

    responder(200, [
        'ok' => $exito,
        'mensaje' => 'Respuesta de encuesta guardada y sincronizada con éxito',
        'response' => $nueva,
        'total' => count($responses)
    ]);
}

// 3. Guardar configuración de preguntas
if ($accion === 'guardar_preguntas' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $nuevasPreguntas = $cuerpo['questions'] ?? null;

    if (!is_array($nuevasPreguntas)) {
        responder(400, ['ok' => false, 'error' => 'Lista de preguntas inválida']);
    }

    $datosActuales['questions'] = $nuevasPreguntas;
    $exito = guardarEncuestas($datosActuales, $archivoPrincipal, $archivoFallback);

    responder(200, [
        'ok' => $exito,
        'mensaje' => 'Preguntas guardadas con éxito',
        'questions' => $nuevasPreguntas
    ]);
}

// 4. Limpiar respuestas de prueba (para iniciar recolección limpia con trabajadores)
if ($accion === 'limpiar' && $metodo === 'POST') {
    if ($tenantQuery !== 'default') {
        $datosActuales['responses'] = array_values(array_filter($responses, function ($r) use ($tenantQuery): bool {
            return normalizarTenant((string) ($r['tenantId'] ?? 'default')) !== $tenantQuery;
        }));
    } else {
        $datosActuales['responses'] = [];
    }
    $exito = guardarEncuestas($datosActuales, $archivoPrincipal, $archivoFallback);

    responder(200, [
        'ok' => $exito,
        'mensaje' => 'Respuestas de prueba eliminadas. El consolidado iniciará desde 0 con trabajadores reales.',
        'responses' => [],
        'total' => 0
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no permitida']);

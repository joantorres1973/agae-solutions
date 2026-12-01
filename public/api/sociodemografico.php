<?php
/**
 * AGAE SOLUTIONS — Sincronización de Encuestas de Perfil Sociodemográfico y Condiciones de Salud (Estándar 3.1.1)
 * Conecta el formulario tipo Google Forms (/encuesta-sociodemografica) con la Base Maestra de Trabajadores y el Diagnóstico de Salud.
 *
 * Acciones:
 *   GET  ?accion=listar   -> Devuelve las respuestas sociodemográficas sincronizadas para el tenant/empresa
 *   POST ?accion=guardar  -> Recibe { response } desde el enlace público y la guarda (actualizando por cédula si ya existía)
 *   POST ?accion=limpiar  -> Limpia las respuestas del tenant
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

function normalizarCedula(string $raw): string
{
    return preg_replace('/[^0-9a-zA-Z]/', '', trim($raw)) ?? '';
}

$archivoPrincipal = __DIR__ . '/data-sociodemografico.php';
$archivoFallback = sys_get_temp_dir() . '/agae_sociodemografico_data.json';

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

    return [
        'responses' => [],
        'ultimaActualizacion' => null
    ];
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
$responses = is_array($datosActuales['responses'] ?? null) ? $datosActuales['responses'] : [];

if ($accion === 'listar') {
    $filtradas = array_values(array_filter($responses, function ($r) use ($tenantQuery): bool {
        if (!is_array($r)) return false;
        $respTenant = normalizarTenant((string) ($r['tenantId'] ?? 'default'));
        if ($tenantQuery !== 'default') {
            return $respTenant === $tenantQuery;
        }
        return $respTenant === 'default';
    }));

    responder(200, [
        'ok' => true,
        'responses' => $filtradas,
        'total' => count($filtradas),
        'ultimaActualizacion' => $datosActuales['ultimaActualizacion'] ?? null
    ]);
}

if ($accion === 'guardar' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $nueva = $cuerpo['response'] ?? null;

    if (!is_array($nueva) || empty($nueva['docNumber']) || empty($nueva['firstName'])) {
        responder(400, ['ok' => false, 'error' => 'Datos del perfil sociodemográfico incompletos']);
    }

    $tenantBody = normalizarTenant((string) ($cuerpo['tenantId'] ?? ($nueva['tenantId'] ?? $tenantQuery)));
    $nueva['tenantId'] = $tenantBody;
    $docClean = normalizarCedula((string) $nueva['docNumber']);

    if (empty($nueva['id'])) {
        $nueva['id'] = 'SOC-' . round(microtime(true) * 1000);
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
        $rDoc = normalizarCedula((string) ($r['docNumber'] ?? ''));
        $rTenant = normalizarTenant((string) ($r['tenantId'] ?? 'default'));
        if ($docClean !== '' && $rDoc === $docClean && $rTenant === $tenantBody) {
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
    $exito = guardarDatos($datosActuales, $archivoPrincipal, $archivoFallback);

    responder(200, [
        'ok' => $exito,
        'mensaje' => 'Perfil sociodemográfico registrado y sincronizado con éxito',
        'response' => $nueva,
        'total' => count($responses)
    ]);
}

if ($accion === 'limpiar' && $metodo === 'POST') {
    if ($tenantQuery !== 'default') {
        $datosActuales['responses'] = array_values(array_filter($responses, function ($r) use ($tenantQuery): bool {
            return normalizarTenant((string) ($r['tenantId'] ?? 'default')) !== $tenantQuery;
        }));
    } else {
        $datosActuales['responses'] = [];
    }
    $exito = guardarDatos($datosActuales, $archivoPrincipal, $archivoFallback);

    responder(200, [
        'ok' => $exito,
        'mensaje' => 'Respuestas sociodemográficas reiniciadas.',
        'responses' => [],
        'total' => 0
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no permitida']);


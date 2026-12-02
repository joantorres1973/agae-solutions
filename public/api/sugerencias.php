<?php
/**
 * AGAE SOLUTIONS — Buzón de Sugerencias de Profesionales
 * Almacenamiento seguro en `data-sugerencias.php` con bloqueo atómico (LOCK_EX).
 */
declare(strict_types=1);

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
    http_response_code(204);
    exit;
}

$archivoDatos = __DIR__ . '/data-sugerencias.php';

function leerSugerencias(string $ruta): array {
    if (!file_exists($ruta)) {
        return [];
    }
    $contenido = @file_get_contents($ruta);
    if ($contenido === false || $contenido === '') {
        return [];
    }
    $pos = strpos($contenido, "\n");
    $json = $pos !== false ? substr($contenido, $pos + 1) : $contenido;
    $data = json_decode(trim($json), true);
    return is_array($data) ? $data : [];
}

function guardarSugerencias(string $ruta, array $items): bool {
    $payload = "<?php exit; ?>\n" . json_encode(array_values($items), JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    return @file_put_contents($ruta, $payload, LOCK_EX) !== false;
}

define('AGAE_MODULOS_LIB', true);
require_once __DIR__ . '/lib-modulos.php';
$ctx = moduloContextoAcceso();

$accion = $_GET['accion'] ?? '';

if ($accion === 'listar') {
    // Todas las sugerencias: solo el Super-Admin. Un cliente solo ve las suyas (por su sesión, no por ?correo=).
    moduloExigirSesion($ctx);
    $todas = leerSugerencias($archivoDatos);
    if (!$ctx['admin']) {
        $correo = strtolower(trim((string)($ctx['sesion']['email'] ?? '')));
        $usuario = strtolower(trim((string)($ctx['sesion']['sub'] ?? '')));
        $todas = array_values(array_filter($todas, function ($item) use ($correo, $usuario) {
            $c = strtolower(trim((string)($item['usuarioCorreo'] ?? '')));
            $u = strtolower(trim((string)($item['usuario'] ?? '')));
            return ($correo !== '' && $c === $correo) || ($usuario !== '' && $u === $usuario);
        }));
    }

    usort($todas, function ($a, $b) {
        return strcmp((string)($b['fechaCreacion'] ?? ''), (string)($a['fechaCreacion'] ?? ''));
    });

    echo json_encode(['ok' => true, 'sugerencias' => $todas], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $accion === 'enviar') {
    $raw = file_get_contents('php://input');
    $body = json_decode($raw ?: '{}', true);
    if (!is_array($body)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Cuerpo JSON inválido.']);
        exit;
    }

    moduloExigirSesion($ctx);
    $sesionSug = $ctx['sesion'] ?? [];
    $asunto = trim((string)($body['asunto'] ?? ''));
    $mensaje = trim((string)($body['mensaje'] ?? ''));
    if ($asunto === '' || $mensaje === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'El asunto y la descripción de la sugerencia son obligatorios.']);
        exit;
    }

    $nueva = [
        'id' => 'sug-' . time() . '-' . bin2hex(random_bytes(3)),
        'empresa' => trim((string)($body['empresa'] ?? 'Sin especificar')),
        'nit' => trim((string)($body['nit'] ?? '')),
        'usuarioNombre' => trim((string)($body['usuarioNombre'] ?? 'Profesional SST')),
        // El correo y el usuario salen de la sesión (no del navegador), para que el historial sea fiable
        'usuarioCorreo' => trim((string)($sesionSug['email'] ?? ($body['usuarioCorreo'] ?? ''))),
        'usuario' => trim((string)($sesionSug['sub'] ?? '')),
        'rol' => trim((string)($body['rol'] ?? 'Profesional')),
        'categoria' => trim((string)($body['categoria'] ?? 'Mejora funcional')),
        'modulo' => trim((string)($body['modulo'] ?? 'General')),
        'prioridad' => trim((string)($body['prioridad'] ?? 'MEDIA')),
        'asunto' => $asunto,
        'mensaje' => $mensaje,
        'estado' => 'PENDIENTE',
        'respuestaAdmin' => '',
        'fechaCreacion' => date('c'),
        'fechaRespuesta' => ''
    ];

    $todas = leerSugerencias($archivoDatos);
    array_unshift($todas, $nueva);

    if (!guardarSugerencias($archivoDatos, $todas)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'No se pudo guardar la sugerencia en el servidor.']);
        exit;
    }

    echo json_encode(['ok' => true, 'sugerencia' => $nueva], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && $accion === 'actualizar_estado') {
    if (!$ctx['admin']) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'Solo el Super-Admin puede responder sugerencias.']);
        exit;
    }
    $raw = file_get_contents('php://input');
    $body = json_decode($raw ?: '{}', true);
    if (!is_array($body) || empty($body['id'])) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'ID de sugerencia requerido.']);
        exit;
    }

    $id = (string)$body['id'];
    $estado = trim((string)($body['estado'] ?? 'EN_REVISION'));
    $respuesta = trim((string)($body['respuestaAdmin'] ?? ''));

    $todas = leerSugerencias($archivoDatos);
    $actualizada = null;

    foreach ($todas as &$item) {
        if (($item['id'] ?? '') === $id) {
            $item['estado'] = $estado;
            $item['respuestaAdmin'] = $respuesta;
            $item['fechaRespuesta'] = date('c');
            $actualizada = $item;
            break;
        }
    }
    unset($item);

    if ($actualizada === null) {
        http_response_code(404);
        echo json_encode(['ok' => false, 'error' => 'Sugerencia no encontrada.']);
        exit;
    }

    if (!guardarSugerencias($archivoDatos, $todas)) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'No se pudo actualizar la sugerencia.']);
        exit;
    }

    echo json_encode(['ok' => true, 'sugerencia' => $actualizada], JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(400);
echo json_encode(['ok' => false, 'error' => 'Acción no válida.']);

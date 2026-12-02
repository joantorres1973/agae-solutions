<?php
/**
 * AGAE SOLUTIONS — Subida Segura de Evidencias, FDS, Informes ONAC y Soportes SG-SST
 * Evita saturar el límite de 5 MB de localStorage guardando los binarios en el servidor
 * bajo custodia aislada por empresa (`public/uploads/{tenantId}/`) con validación de magic bytes MIME.
 *
 * Uso:
 *   POST /api/archivos.php?tenant=xxx
 *   JSON Body: { "fileName": "informe.pdf", "dataUrl": "data:application/pdf;base64,...", "tenantId": "901..." }
 */
declare(strict_types=1);

@ini_set('memory_limit', '256M');
@ini_set('max_execution_time', '60');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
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
header('Access-Control-Allow-Methods: POST, OPTIONS');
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

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    responder(405, ['ok' => false, 'error' => 'Método no permitido']);
}

function normalizarTenant(string $raw): string
{
    $clean = strtolower(preg_replace('/[^a-zA-Z0-9_-]/', '', $raw) ?? '');
    return $clean !== '' ? substr($clean, 0, 64) : 'general';
}

$cuerpo = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($cuerpo)) {
    responder(400, ['ok' => false, 'error' => 'Cuerpo JSON inválido']);
}

// SEGURIDAD: antes cualquiera en internet podía subir archivos (hasta 15 MB) a la carpeta de cualquier empresa.
// Ahora se exige sesión y el archivo va SIEMPRE a la carpeta de la empresa de la sesión.
define('AGAE_MODULOS_LIB', true);
require_once __DIR__ . '/lib-modulos.php';
$ctx = moduloContextoAcceso();
moduloExigirSesion($ctx);
$tenantSolicitado = normalizarTenant((string) ($cuerpo['tenantId'] ?? ($_GET['tenant'] ?? 'general')));
$tenantId = ($ctx['admin'] || moduloTenantPermitido($ctx, $tenantSolicitado))
    ? $tenantSolicitado
    : normalizarTenant(moduloTenantPrincipal($ctx, 'general'));
$nombreOriginal = basename((string) ($cuerpo['fileName'] ?? 'evidencia'));
$dataUrl = (string) ($cuerpo['dataUrl'] ?? '');

if ($dataUrl === '' || !str_contains($dataUrl, 'base64,')) {
    responder(400, ['ok' => false, 'error' => 'Contenido de archivo Base64 inválido']);
}

$partes = explode('base64,', $dataUrl, 2);
$binario = base64_decode($partes[1], true);
if ($binario === false) {
    responder(400, ['ok' => false, 'error' => 'No se pudo decodificar el archivo']);
}

// Límite máximo 15 MB por archivo
if (strlen($binario) > 15 * 1024 * 1024) {
    responder(413, ['ok' => false, 'error' => 'El archivo supera el límite máximo permitido de 15 MB']);
}

// Validar tipo MIME real por magic bytes
$finfo = new finfo(FILEINFO_MIME_TYPE);
$mimeReal = (string) $finfo->buffer($binario);

$mimesPermitidos = [
    'application/pdf' => 'pdf',
    'image/jpeg'      => 'jpg',
    'image/png'       => 'png',
    'image/webp'      => 'webp',
    'image/gif'       => 'gif'
];

if (!isset($mimesPermitidos[$mimeReal])) {
    responder(415, [
        'ok' => false,
        'error' => 'Tipo de archivo no permitido por seguridad (' . $mimeReal . '). Solo se admiten PDF, JPG, PNG o WEBP.'
    ]);
}

$ext = $mimesPermitidos[$mimeReal];
$baseLimpio = preg_replace('/[^a-zA-Z0-9_-]/', '_', pathinfo($nombreOriginal, PATHINFO_FILENAME)) ?? 'soporte';
$baseLimpio = substr($baseLimpio, 0, 50);
// Parte aleatoria larga: la URL del archivo es su única protección de lectura, no debe poder adivinarse
$nombreFinal = $baseLimpio . '_' . date('Ymd_His') . '_' . bin2hex(random_bytes(16)) . '.' . $ext;

$raizUploads = dirname(__DIR__) . '/uploads';
if (!is_dir($raizUploads)) {
    @mkdir($raizUploads, 0755, true);
}

// .htaccess de /uploads: sin listado de carpetas, sin ejecución de scripts, y los archivos (soportes con
// datos personales: hoja de vida, licencias, cursos) nunca se indexan en buscadores ni se guardan en cachés
// compartidas aunque alguien comparta el enlace. Se reescribe cuando cambia la versión de las reglas.
// (Los exámenes médicos e incapacidades NO se suben aquí: viajan dentro del estado de la empresa, con sesión.)
$htaccessUploads = $raizUploads . '/.htaccess';
$reglas = "# agae-uploads-v2\n"
    . "Options -Indexes\n"
    . "<FilesMatch \"\\.(php|phtml|php3|php4|php5|php7|phps|phar|pl|py|cgi|sh|htaccess)$\">\n  Require all denied\n</FilesMatch>\n"
    . "<IfModule mod_headers.c>\n"
    . "  Header set X-Robots-Tag \"noindex, nofollow, noarchive\"\n"
    . "  Header set Cache-Control \"private, max-age=86400\"\n"
    . "  Header set X-Content-Type-Options \"nosniff\"\n"
    . "  Header set Referrer-Policy \"no-referrer\"\n"
    . "</IfModule>\n";
if (!is_file($htaccessUploads) || !str_contains((string) @file_get_contents($htaccessUploads), '# agae-uploads-v2')) {
    @file_put_contents($htaccessUploads, $reglas);
}

$dirTenant = $raizUploads . '/' . $tenantId;
if (!is_dir($dirTenant)) {
    @mkdir($dirTenant, 0755, true);
}

$rutaDestino = $dirTenant . '/' . $nombreFinal;
if (@file_put_contents($rutaDestino, $binario, LOCK_EX) === false) {
    responder(500, ['ok' => false, 'error' => 'Error al escribir archivo en el servidor']);
}

$urlPublica = '/uploads/' . $tenantId . '/' . $nombreFinal;

responder(200, [
    'ok' => true,
    'url' => $urlPublica,
    'fileName' => $nombreFinal,
    'mimeType' => $mimeReal,
    'sizeBytes' => strlen($binario)
]);


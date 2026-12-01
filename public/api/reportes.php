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
        'reports' => array_slice($reports, 0, 2000),
        'ultimaActualizacion' => date('c')
    ];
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
$empresaQuery = normalizarTenant((string) ($_GET['empresa'] ?? ''));
$reports = leerReportes($archivoPrincipal, $archivoFallback);

// 1. Listar reportes filtrados por tenant/empresa
if ($accion === 'listar') {
    $filtrados = array_values(array_filter($reports, function ($r) use ($tenantQuery, $empresaQuery): bool {
        if (!is_array($r)) return false;
        $repTenant = normalizarTenant((string) ($r['tenantId'] ?? 'default'));
        $repCompany = normalizarTenant((string) ($r['companyName'] ?? ''));
        if ($tenantQuery === 'default' || $repTenant === 'default') {
            return true;
        }
        if ($repTenant === $tenantQuery) {
            return true;
        }
        if ($empresaQuery !== '' && ($repCompany === $empresaQuery || $repTenant === $empresaQuery)) {
            return true;
        }
        return false;
    }));

    responder(200, [
        'ok' => true,
        'reports' => $filtrados,
        'total' => count($filtrados)
    ]);
}

// 2. Guardar reporte desde el celular
if ($accion === 'guardar' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $nuevoReporte = $cuerpo['report'] ?? null;

    if (!is_array($nuevoReporte) || empty($nuevoReporte['id'])) {
        responder(400, ['ok' => false, 'error' => 'Reporte inválido']);
    }

    $tenantBody = normalizarTenant((string) ($cuerpo['tenantId'] ?? ($nuevoReporte['tenantId'] ?? $tenantQuery)));
    $nuevoReporte['tenantId'] = $tenantBody;

    $indice = -1;
    foreach ($reports as $i => $r) {
        if (($r['id'] ?? '') === $nuevoReporte['id'] || ($r['consecutive'] ?? '') === ($nuevoReporte['consecutive'] ?? '')) {
            $indice = $i;
            break;
        }
    }

    if ($indice >= 0) {
        $reports[$indice] = $nuevoReporte;
    } else {
        array_unshift($reports, $nuevoReporte);
    }

    $exito = guardarReportes($reports, $archivoPrincipal, $archivoFallback);

    responder(200, [
        'ok' => $exito,
        'mensaje' => 'Reporte guardado y sincronizado con éxito',
        'report' => $nuevoReporte
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no permitida']);

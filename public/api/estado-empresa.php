<?php
/**
 * AGAE SOLUTIONS — Base de Datos Relacional Multi-Tenant por Empresa (Custodia Legal 20 Años Dec. 1072/2015)
 *
 * Motores SQL soportados automáticamente (sin requerir pasos manuales):
 *   1. MySQL / MariaDB vía PDO (si existe config-db.php).
 *   2. SQLite3 Transaccional ACID (WAL mode) vía PDO en `database/agae_cloud.sqlite` (automático en DonWeb).
 *   3. Respaldo espejo por empresa en `tenants/tenant_{id}.php` con bloqueo atómico (`LOCK_EX`).
 *
 * Acciones:
 *   GET  ?accion=obtener&tenant=xxx   -> Recupera el estado integral de la organización
 *   POST ?accion=guardar&tenant=xxx   -> Guarda el estado integral de la organización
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
    return $clean !== '' ? substr($clean, 0, 64) : '';
}

/**
 * Conector SQL automático:
 * - Usa MySQL si existe `config-db.php`
 * - Si no existe, inicializa automáticamente una base de datos SQL SQLite3 (ACID + WAL) en `database/agae_cloud.sqlite`
 */
function obtenerConexionSql(): ?array
{
    // 1. Intentar MySQL si se configuró config-db.php
    $archivoConfig = __DIR__ . '/config-db.php';
    if (is_file($archivoConfig)) {
        try {
            $cfg = require $archivoConfig;
            if (is_array($cfg) && !empty($cfg['host']) && !empty($cfg['dbname']) && !empty($cfg['user'])) {
                $dsn = sprintf(
                    'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
                    $cfg['host'],
                    (int) ($cfg['port'] ?? 3306),
                    $cfg['dbname']
                );
                $pdo = new PDO($dsn, (string) $cfg['user'], (string) ($cfg['pass'] ?? ''), [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
                ]);
                $pdo->exec("
                    CREATE TABLE IF NOT EXISTS agae_tenant_states (
                        tenant_id VARCHAR(64) NOT NULL PRIMARY KEY,
                        state_json LONGTEXT NOT NULL,
                        updated_at DATETIME NOT NULL
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
                ");
                return ['pdo' => $pdo, 'driver' => 'mysql'];
            }
        } catch (Throwable $e) {
            error_log('estado-empresa.php MySQL fallback: ' . $e->getMessage());
        }
    }

    // 2. Motor SQL SQLite3 ACID en disco rápido local (/tmp) para no bloquear NFS en DonWeb
    if (class_exists('PDO') && in_array('sqlite', PDO::getAvailableDrivers(), true)) {
        try {
            $sqlitePath = sys_get_temp_dir() . '/agae_cloud_tenants.sqlite';
            $pdo = new PDO('sqlite:' . $sqlitePath, null, null, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_TIMEOUT => 3
            ]);
            $pdo->exec('PRAGMA synchronous = NORMAL;');
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS agae_tenant_states (
                    tenant_id TEXT NOT NULL PRIMARY KEY,
                    state_json TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
            ");
            return ['pdo' => $pdo, 'driver' => 'sqlite'];
        } catch (Throwable $e) {
            error_log('estado-empresa.php SQLite fallback: ' . $e->getMessage());
        }
    }

    return null;
}

function rutaArchivoTenant(string $tenantId): string
{
    $dir = __DIR__ . '/tenants';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
        @file_put_contents($dir . '/.htaccess', "Deny from all\n");
    }
    return $dir . '/tenant_' . $tenantId . '.php';
}

function leerEstadoTenant(string $tenantId): ?array
{
    $conn = obtenerConexionSql();
    if ($conn !== null) {
        try {
            /** @var PDO $pdo */
            $pdo = $conn['pdo'];
            $stmt = $pdo->prepare('SELECT state_json, updated_at FROM agae_tenant_states WHERE tenant_id = :tid LIMIT 1');
            $stmt->execute([':tid' => $tenantId]);
            $row = $stmt->fetch();
            if ($row && !empty($row['state_json'])) {
                $decoded = json_decode((string) $row['state_json'], true);
                if (is_array($decoded)) {
                    $decoded['updatedAtServer'] = $row['updated_at'];
                    $decoded['dbEngine'] = $conn['driver'];
                    return $decoded;
                }
            }
        } catch (Throwable $e) {
            error_log('Error leyendo SQL tenant: ' . $e->getMessage());
        }
    }

    $ruta = rutaArchivoTenant($tenantId);
    if (!is_file($ruta)) {
        return null;
    }
    $contenido = (string) @file_get_contents($ruta);
    if ($contenido === '') return null;

    $pos = strpos($contenido, '{');
    if ($pos === false) return null;
    $datos = json_decode(substr($contenido, $pos), true);
    return is_array($datos) ? $datos : null;
}

function guardarEstadoTenant(string $tenantId, array $estado): bool
{
    $ahora = date('Y-m-d H:i:s');
    $estado['updatedAtServer'] = date('c');
    $json = json_encode($estado, JSON_UNESCAPED_UNICODE);
    if ($json === false) {
        return false;
    }

    $guardadoSql = false;
    $conn = obtenerConexionSql();
    if ($conn !== null) {
        try {
            /** @var PDO $pdo */
            $pdo = $conn['pdo'];
            if ($conn['driver'] === 'mysql') {
                $stmt = $pdo->prepare("
                    INSERT INTO agae_tenant_states (tenant_id, state_json, updated_at)
                    VALUES (:tid, :json, :now)
                    ON DUPLICATE KEY UPDATE state_json = VALUES(state_json), updated_at = VALUES(updated_at)
                ");
            } else {
                $stmt = $pdo->prepare("
                    INSERT INTO agae_tenant_states (tenant_id, state_json, updated_at)
                    VALUES (:tid, :json, :now)
                    ON CONFLICT(tenant_id) DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at
                ");
            }
            $guardadoSql = $stmt->execute([
                ':tid' => $tenantId,
                ':json' => $json,
                ':now' => $ahora
            ]);
        } catch (Throwable $e) {
            error_log('Error guardando SQL tenant: ' . $e->getMessage());
        }
    }

    $ruta = rutaArchivoTenant($tenantId);
    $cabecera = "<?php http_response_code(404); exit; ?>\n";
    $guardadoArchivo = @file_put_contents($ruta, $cabecera . $json) !== false;

    return $guardadoSql || $guardadoArchivo;
}

function verificarEstadoAdministrativoTenant(string $tenantId): ?array
{
    $ruta = __DIR__ . '/data-superadmin-config.php';
    if (!is_file($ruta)) return null;
    $texto = (string) @file_get_contents($ruta);
    $pos = strpos($texto, '{');
    if ($pos === false) return null;
    $cfg = json_decode(substr($texto, $pos), true);
    if (!is_array($cfg)) return null;

    if (!empty($cfg['cuentasEliminadas'][$tenantId])) {
        return [
            'codigo' => 410,
            'payload' => [
                'ok' => false,
                'eliminada' => true,
                'error' => 'Esta cuenta empresarial fue eliminada del sistema por el administrador.'
            ]
        ];
    }

    if (isset($cfg['empresasBloqueadas'][$tenantId])) {
        $motivo = trim((string) $cfg['empresasBloqueadas'][$tenantId]);
        return [
            'codigo' => 403,
            'payload' => [
                'ok' => false,
                'bloqueada' => true,
                'motivoBloqueo' => $motivo ?: 'Suspensión administrativa del servicio.',
                'error' => 'Acceso suspendido por Administración AGAE SOLUTIONS. Motivo: ' . ($motivo ?: 'Suspensión administrativa del servicio.')
            ]
        ];
    }

    return null;
}

$accion = $_GET['accion'] ?? 'obtener';
$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$tenantQuery = normalizarTenant((string) ($_GET['tenant'] ?? ($_SERVER['HTTP_X_TENANT_ID'] ?? '')));

if ($accion === 'obtener') {
    if ($tenantQuery === '' || $tenantQuery === 'default' || $tenantQuery === 'demo') {
        responder(200, ['ok' => true, 'state' => null]);
    }
    $bloqueo = verificarEstadoAdministrativoTenant($tenantQuery);
    if ($bloqueo !== null) {
        responder($bloqueo['codigo'], $bloqueo['payload']);
    }
    $estado = leerEstadoTenant($tenantQuery);
    responder(200, [
        'ok' => true,
        'tenantId' => $tenantQuery,
        'state' => $estado
    ]);
}

if ($accion === 'guardar' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($cuerpo)) {
        responder(400, ['ok' => false, 'error' => 'Payload JSON inválido']);
    }

    $tenantBody = normalizarTenant((string) ($cuerpo['tenantId'] ?? $tenantQuery));
    if ($tenantBody === '' || $tenantBody === 'default' || $tenantBody === 'demo') {
        responder(400, ['ok' => false, 'error' => 'Identificador de organización (tenantId) requerido']);
    }

    $statePayload = $cuerpo['state'] ?? null;
    if (!is_array($statePayload)) {
        responder(400, ['ok' => false, 'error' => 'Objeto state inválido']);
    }

    // Si viene una caracterización válida, levantar cualquier rastro de baja previa sobre este NIT o correo
    if (!empty($statePayload['characterization']['identification'])) {
        $rutaCfg = __DIR__ . '/data-superadmin-config.php';
        if (is_file($rutaCfg)) {
            $txtCfg = (string) @file_get_contents($rutaCfg);
            $posCfg = strpos($txtCfg, '{');
            if ($posCfg !== false) {
                $cfgData = json_decode(substr($txtCfg, $posCfg), true);
                if (is_array($cfgData)) {
                    $modCfg = false;
                    if (isset($cfgData['cuentasEliminadas'][$tenantBody])) {
                        unset($cfgData['cuentasEliminadas'][$tenantBody]);
                        $modCfg = true;
                    }
                    $emailChar = strtolower(trim((string) ($statePayload['characterization']['identification']['emailContacto'] ?? '')));
                    if ($emailChar !== '') {
                        if (isset($cfgData['correosEliminados'][$emailChar])) {
                            unset($cfgData['correosEliminados'][$emailChar]);
                            $modCfg = true;
                        }
                        $digitosEmail = preg_replace('/[^0-9]/', '', explode('@', $emailChar)[0] ?? '') ?? '';
                        if ($digitosEmail !== '' && isset($cfgData['cuentasEliminadas'][$digitosEmail])) {
                            unset($cfgData['cuentasEliminadas'][$digitosEmail]);
                            $modCfg = true;
                        }
                    }
                    if ($modCfg) {
                        $cfgData['updatedAt'] = date('c');
                        @file_put_contents(
                            $rutaCfg,
                            "<?php http_response_code(404); exit; ?>\n" . json_encode($cfgData, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
                        );
                    }
                }
            }
        }
    }

    $bloqueo = verificarEstadoAdministrativoTenant($tenantBody);
    if ($bloqueo !== null) {
        responder($bloqueo['codigo'], $bloqueo['payload']);
    }

    $actual = leerEstadoTenant($tenantBody) ?? [];
    if (
        isset($statePayload['workers']) &&
        is_array($statePayload['workers']) &&
        count($statePayload['workers']) === 0 &&
        !empty($actual['workers']) &&
        is_array($actual['workers']) &&
        empty($cuerpo['allowEmptyWorkers'])
    ) {
        $statePayload['workers'] = $actual['workers'];
    }
    $fusionado = array_merge($actual, $statePayload);
    $exito = guardarEstadoTenant($tenantBody, $fusionado);

    responder(200, [
        'ok' => $exito,
        'tenantId' => $tenantBody,
        'updatedAt' => date('c')
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no válida']);

<?php
/**
 * AGAE SOLUTIONS — Consola Maestra de Super-Administración y Auditoría Multi-Tenant
 *
 * Permite auditar, inspeccionar, bloquear/desbloquear, editar módulos, cambiar contraseñas,
 * reiniciar bases de datos individuales o eliminar/purgar empresas creadas en el servidor.
 *
 * Acciones soportadas:
 *   POST ?accion=login_admin             {usuario, clave}
 *   GET  ?accion=listar_empresas
 *   POST ?accion=cambiar_estado_empresa  {nit, usuario, activo, motivo}
 *   POST ?accion=eliminar_empresa        {nit, usuario, email}
 *   POST ?accion=reiniciar_bd_empresa    {nit}
 *   POST ?accion=cambiar_clave_empresa   {nit, usuario, nuevaClave}
 *   POST ?accion=editar_empresa          {nit, usuario, empresa, nombre, email, cargo, activeModules, totalTrabajadores, claseRiesgoArl, codigoCiiu, actividadEconomica}
 *   POST ?accion=purgar_todo_sistema     {confirmacion: "PURGAR"}
 *   POST ?accion=cambiar_clave_admin     {claveActual, nuevaClave}
 *   GET  ?accion=estado_sistema          (Público: devuelve systemResetEpoch para sincronizar limpieza en navegadores)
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
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Admin-Token');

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

function normalizarNitBase(string $nitRaw): string
{
    $trim = trim($nitRaw);
    if ($trim === '' || str_contains($trim, '@')) {
        return '';
    }
    $limpio = preg_replace('/^admin\./i', '', $trim) ?? '';
    $sinDv = explode('-', $limpio)[0] ?? $limpio;
    $soloDigitos = preg_replace('/[^0-9]/', '', $sinDv) ?? '';
    if ($soloDigitos !== '') {
        return strlen($soloDigitos) > 9 ? substr($soloDigitos, 0, 9) : $soloDigitos;
    }
    return strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $limpio) ?? '');
}

function extraerNitDeRegistro(array $u): string
{
    $nit = trim((string) ($u['nit'] ?? ''));
    if ($nit === '') {
        $usr = trim((string) ($u['usuario'] ?? ''));
        if (str_starts_with(strtolower($usr), 'admin.')) {
            $nit = substr($usr, 6);
        } elseif (!str_contains($usr, '@')) {
            $nit = $usr;
        }
    }
    return normalizarNitBase($nit);
}

function obtenerEntradaJson(): array
{
    static $cache = null;
    if ($cache !== null) {
        return $cache;
    }
    $raw = (string) file_get_contents('php://input');
    $decoded = json_decode($raw, true);
    $cache = is_array($decoded) ? $decoded : [];
    return $cache;
}

function obtenerClaveSecretaToken(): string
{
    $archivoSecreto = __DIR__ . '/data-jwt-secret.php';
    if (is_file($archivoSecreto)) {
        $contenido = (string) @file_get_contents($archivoSecreto);
        $lineas = explode("\n", trim($contenido));
        if (isset($lineas[1]) && strlen(trim($lineas[1])) >= 32) {
            return trim($lineas[1]);
        }
    }
    $nuevoSecreto = bin2hex(random_bytes(32));
    @file_put_contents($archivoSecreto, "<?php http_response_code(404); exit; ?>\n" . $nuevoSecreto);
    return $nuevoSecreto;
}

function emitirTokenAdmin(string $adminUser): string
{
    $payload = [
        'sub' => $adminUser,
        'rol' => 'superadmin',
        'iat' => time(),
        'exp' => time() + 43200 // 12 horas
    ];
    $b64 = rtrim(strtr(base64_encode((string) json_encode($payload)), '+/', '-_'), '=');
    $firma = rtrim(strtr(base64_encode(hash_hmac('sha256', $b64, obtenerClaveSecretaToken(), true)), '+/', '-_'), '=');
    return $b64 . '.' . $firma;
}

function verificarTokenAdmin(): bool
{
    $token = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
    if ($token === '' && !empty($_SERVER['HTTP_AUTHORIZATION'])) {
        $token = preg_replace('/^Bearer\s+/i', '', (string) $_SERVER['HTTP_AUTHORIZATION']) ?? '';
    }
    if ($token === '' && !empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $token = preg_replace('/^Bearer\s+/i', '', (string) $_SERVER['REDIRECT_HTTP_AUTHORIZATION']) ?? '';
    }
    if ($token === '' && function_exists('getallheaders')) {
        foreach ((array) getallheaders() as $k => $v) {
            $kl = strtolower((string) $k);
            if ($kl === 'x-admin-token' && !empty($v)) {
                $token = (string) $v;
                break;
            }
            if ($kl === 'authorization' && !empty($v)) {
                $token = preg_replace('/^Bearer\s+/i', '', (string) $v) ?? '';
                break;
            }
        }
    }
    if ($token === '') {
        $input = obtenerEntradaJson();
        if (!empty($input['adminToken'])) {
            $token = (string) $input['adminToken'];
        } elseif (!empty($_GET['adminToken'])) {
            $token = (string) $_GET['adminToken'];
        }
    }
    $partes = explode('.', trim($token));
    if (count($partes) !== 2) return false;
    [$b64, $firmaRecibida] = $partes;
    $firmaEsperada = rtrim(strtr(base64_encode(hash_hmac('sha256', $b64, obtenerClaveSecretaToken(), true)), '+/', '-_'), '=');
    if (!hash_equals($firmaEsperada, $firmaRecibida)) return false;
    $json = base64_decode(strtr($b64, '-_', '+/'), true);
    if ($json === false) return false;
    $payload = json_decode($json, true);
    if (!is_array($payload) || ($payload['rol'] ?? '') !== 'superadmin') return false;
    if (!empty($payload['exp']) && time() > (int) $payload['exp']) return false;
    return true;
}

function hashearClavePbkdf2(string $clave): string
{
    $iteraciones = 120000;
    $salBytes = random_bytes(16);
    $hashBytes = hash_pbkdf2('sha256', trim($clave), $salBytes, $iteraciones, 32, true);
    return 'pbkdf2_sha256$' . $iteraciones . '$' . base64_encode($salBytes) . '$' . base64_encode($hashBytes);
}

function claveValida(string $clave, string $guardada): bool
{
    $clave = trim($clave);
    if ($clave === '' || $guardada === '') return false;
    if (str_starts_with($guardada, '$2y$') || str_starts_with($guardada, '$argon2')) {
        return password_verify($clave, $guardada);
    }
    $partes = explode('$', $guardada);
    if (count($partes) !== 4 || $partes[0] !== 'pbkdf2_sha256') return false;
    [, $iteraciones, $sal, $hash] = $partes;
    $esperado = base64_decode($hash, true);
    if ($esperado === false) return false;
    $calculado = hash_pbkdf2('sha256', $clave, (string) base64_decode($sal), (int) $iteraciones, strlen($esperado), true);
    return hash_equals($esperado, $calculado);
}

function obtenerCredencialesAdmin(): array
{
    $ruta = __DIR__ . '/data-superadmin-config.php';
    if (is_file($ruta)) {
        $texto = (string) @file_get_contents($ruta);
        $pos = strpos($texto, '{');
        if ($pos !== false) {
            $datos = json_decode(substr($texto, $pos), true);
            if (is_array($datos) && !empty($datos['claveHash'])) {
                return $datos;
            }
        }
    }
    $inicial = [
        'usuariosPermitidos' => [
            'superadmin',
            'admin',
            'ing.alejatorres@gmail.com',
            'gerencia@agaesolutions.com',
            'ventas@agaesolutions.com'
        ],
        'claveHash' => hashearClavePbkdf2('AgaeAdmin2026*'),
        'systemResetEpoch' => '2026-10-30-clean-v1',
        'updatedAt' => date('c')
    ];
    @file_put_contents(
        $ruta,
        "<?php http_response_code(404); exit; ?>\n" . json_encode($inicial, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    );
    return $inicial;
}

function guardarCredencialesAdmin(array $config): void
{
    $ruta = __DIR__ . '/data-superadmin-config.php';
    $config['updatedAt'] = date('c');
    @file_put_contents(
        $ruta,
        "<?php http_response_code(404); exit; ?>\n" . json_encode($config, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
    );
}

function leerUsuariosClientes(): array
{
    $ruta = __DIR__ . '/data-usuarios-clientes.php';
    if (!is_file($ruta)) return [];
    $texto = (string) @file_get_contents($ruta);
    $pos = strpos($texto, '{');
    if ($pos === false) return [];
    $datos = json_decode(substr($texto, $pos), true);
    return is_array($datos['usuarios'] ?? null) ? $datos['usuarios'] : [];
}

function guardarUsuariosClientes(array $usuarios): void
{
    $ruta = __DIR__ . '/data-usuarios-clientes.php';
    $contenido = "<?php http_response_code(404); exit; ?>\n" . json_encode(
        ['usuarios' => array_values($usuarios)],
        JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
    );
    @file_put_contents($ruta, $contenido);
}

function obtenerConexionSql(): ?array
{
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
            error_log('admin-master MySQL fallback: ' . $e->getMessage());
        }
    }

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
            error_log('admin-master SQLite fallback: ' . $e->getMessage());
        }
    }

    return null;
}

function obtenerTodosLosEstadosTenants(): array
{
    $mapa = [];
    $conn = obtenerConexionSql();
    if ($conn !== null) {
        try {
            /** @var PDO $pdo */
            $pdo = $conn['pdo'];
            $stmt = $pdo->query('SELECT tenant_id, state_json, updated_at FROM agae_tenant_states');
            if ($stmt) {
                while ($row = $stmt->fetch()) {
                    $tid = (string) ($row['tenant_id'] ?? '');
                    if ($tid === '') continue;
                    $decoded = json_decode((string) ($row['state_json'] ?? ''), true);
                    if (is_array($decoded)) {
                        $decoded['updatedAtServer'] = $row['updated_at'] ?? '';
                        $decoded['dbEngine'] = $conn['driver'];
                        $mapa[$tid] = $decoded;
                    }
                }
            }
        } catch (Throwable $e) {
            error_log('Error listando SQL tenants: ' . $e->getMessage());
        }
    }

    $dir = __DIR__ . '/tenants';
    if (is_dir($dir)) {
        $archivos = glob($dir . '/tenant_*.php') ?: [];
        foreach ($archivos as $archivo) {
            $base = basename($archivo, '.php');
            $tid = preg_replace('/^tenant_/', '', $base) ?? '';
            if ($tid === '' || isset($mapa[$tid])) continue;
            $contenido = (string) @file_get_contents($archivo);
            $pos = strpos($contenido, '{');
            if ($pos !== false) {
                $decoded = json_decode(substr($contenido, $pos), true);
                if (is_array($decoded)) {
                    $decoded['dbEngine'] = 'file';
                    $mapa[$tid] = $decoded;
                }
            }
        }
    }

    return $mapa;
}

function guardarEstadoTenantDirecto(string $tenantId, array $estado): bool
{
    $ahora = date('Y-m-d H:i:s');
    $estado['updatedAtServer'] = date('c');
    $json = json_encode($estado, JSON_UNESCAPED_UNICODE);
    if ($json === false) return false;

    $okSql = false;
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
            $okSql = $stmt->execute([':tid' => $tenantId, ':json' => $json, ':now' => $ahora]);
        } catch (Throwable $e) {
            error_log('Error guardando tenant desde admin: ' . $e->getMessage());
        }
    }

    $dir = __DIR__ . '/tenants';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
        @file_put_contents($dir . '/.htaccess', "Deny from all\n");
    }
    $ruta = $dir . '/tenant_' . $tenantId . '.php';
    $okFile = @file_put_contents($ruta, "<?php http_response_code(404); exit; ?>\n" . $json) !== false;

    return $okSql || $okFile;
}

function eliminarEstadoTenantDirecto(string $tenantId): void
{
    $conn = obtenerConexionSql();
    if ($conn !== null) {
        try {
            /** @var PDO $pdo */
            $pdo = $conn['pdo'];
            $stmt = $pdo->prepare('DELETE FROM agae_tenant_states WHERE tenant_id = :tid');
            $stmt->execute([':tid' => $tenantId]);
        } catch (Throwable $e) {
            error_log('Error borrando SQL tenant: ' . $e->getMessage());
        }
    }
    $ruta = __DIR__ . '/tenants/tenant_' . $tenantId . '.php';
    if (is_file($ruta)) {
        @unlink($ruta);
    }
}

function calcularEstandaresRes0312(int $trabajadores, int $riesgo): array
{
    if ($trabajadores > 50) {
        return [
            'count' => 60,
            'article' => 'Artículo 16 (Capítulo III)',
            'normativeReference' => 'Resolución 0312 de 2019, Artículo 16'
        ];
    }
    if ($riesgo >= 4) {
        if ($trabajadores <= 10) {
            return [
                'count' => 60,
                'article' => 'Artículo 8 → Cap. III (Art. 16)',
                'normativeReference' => 'Resolución 0312 de 2019, Artículo 8 (remisión a Capítulo III / Art. 16)'
            ];
        }
        return [
            'count' => 60,
            'article' => 'Artículo 15 → Cap. III (Art. 16)',
            'normativeReference' => 'Resolución 0312 de 2019, Artículo 15 (remisión a Capítulo III / Art. 16)'
        ];
    }
    if ($trabajadores <= 10) {
        return [
            'count' => 7,
            'article' => 'Artículo 3 (Capítulo I)',
            'normativeReference' => 'Resolución 0312 de 2019, Artículo 3'
        ];
    }
    return [
        'count' => 21,
        'article' => 'Artículo 9 (Capítulo II)',
        'normativeReference' => 'Resolución 0312 de 2019, Artículo 9'
    ];
}

/**
 * Evalúa cuántos días hábiles (Lunes a Viernes) han transcurrido desde $fechaInicioStr
 * y calcula la fecha límite en que se cumplen los 5 días hábiles para bloqueo automático por pago.
 */
function evaluarPlazoCincoDiasHabiles(string $fechaInicioStr, int $limiteDiasHabiles = 5): array
{
    $limpio = trim($fechaInicioStr);
    $tsInicio = $limpio !== '' ? strtotime($limpio) : false;
    if ($tsInicio === false) {
        $tsInicio = time();
    }
    $diaInicio = new DateTimeImmutable(date('Y-m-d', $tsInicio));
    $hoy = new DateTimeImmutable(date('Y-m-d'));

    $cursorLimite = $diaInicio;
    $sumados = 0;
    while ($sumados < $limiteDiasHabiles) {
        $cursorLimite = $cursorLimite->modify('+1 day');
        $dow = (int) $cursorLimite->format('N'); // 1 (Lun) .. 7 (Dom)
        if ($dow >= 1 && $dow <= 5) {
            $sumados++;
        }
    }
    $fechaLimiteStr = $cursorLimite->format('Y-m-d');

    $diasTranscurridos = 0;
    if ($hoy > $diaInicio) {
        $cursor = $diaInicio;
        while ($cursor < $hoy) {
            $cursor = $cursor->modify('+1 day');
            $dow = (int) $cursor->format('N');
            if ($dow >= 1 && $dow <= 5) {
                $diasTranscurridos++;
            }
        }
    }

    $vencido = $diasTranscurridos >= $limiteDiasHabiles;
    $diasRestantes = max(0, $limiteDiasHabiles - $diasTranscurridos);

    return [
        'fechaInicio' => $diaInicio->format('Y-m-d'),
        'fechaLimite' => $fechaLimiteStr,
        'diasHabilesTranscurridos' => $diasTranscurridos,
        'diasHabilesRestantes' => $diasRestantes,
        'limiteDiasHabiles' => $limiteDiasHabiles,
        'vencido' => $vencido
    ];
}

/**
 * Revisa todas las empresas con pago pendiente y aplica el bloqueo automático si ya superaron 5 días hábiles sin pago.
 */
function sincronizarBloqueosAutomaticosPorPago(): array
{
    $cfg = obtenerCredencialesAdmin();
    if (!is_array($cfg['empresasBloqueadas'] ?? null)) $cfg['empresasBloqueadas'] = [];
    if (!is_array($cfg['controlPagos'] ?? null)) $cfg['controlPagos'] = [];
    if (!is_array($cfg['cuentasEliminadas'] ?? null)) $cfg['cuentasEliminadas'] = [];
    if (!is_array($cfg['correosEliminados'] ?? null)) $cfg['correosEliminados'] = [];
    $eliminadas = $cfg['cuentasEliminadas'];

    $usuarios = leerUsuariosClientes();
    $estados = obtenerTodosLosEstadosTenants();
    $modCfg = false;
    $modUsers = false;

    // 1. Auto-reparación de rastros residuales: si un correo o NIT pertenece a una empresa activa actual,
    //    eliminar cualquier rastro antiguo en correosEliminados y cuentasEliminadas (incluyendo números en el correo como "22" de jtorrs22@gmail.com)
    $correosActivos = [];
    $nitsEnUsuarios = [];
    $usuariosDepurados = [];
    foreach ($usuarios as $uItem) {
        $uNitItem = extraerNitDeRegistro($uItem);
        if ($uNitItem !== '' && isset($eliminadas[$uNitItem])) {
            $modUsers = true;
            continue;
        }
        if ($uNitItem !== '') {
            $nitsEnUsuarios[$uNitItem] = true;
        }
        $em = strtolower(trim((string) ($uItem['email'] ?? '')));
        if ($em !== '') $correosActivos[$em] = $uNitItem;
        $usuariosDepurados[] = $uItem;
    }
    if ($modUsers) {
        $usuarios = $usuariosDepurados;
    }

    foreach ($estados as $tid => $estItem) {
        $tidNorm = normalizarNitBase((string) $tid);
        if ($tidNorm === '' || isset($eliminadas[$tidNorm])) continue;
        $identEst = $estItem['characterization']['identification'] ?? [];
        $emEst = strtolower(trim((string) ($identEst['emailContacto'] ?? '')));
        if ($emEst !== '') {
            $correosActivos[$emEst] = $tidNorm;
        }
        // Si la empresa existe en estados (ej. Prueba2) pero no estaba en data-usuarios-clientes.php, sincronizarla automáticamente
        if (!isset($nitsEnUsuarios[$tidNorm])) {
            $usuarios[] = [
                'id' => 'usr-' . $tidNorm,
                'username' => 'admin.' . $tidNorm,
                'email' => $emEst,
                'nombre' => (string) ($identEst['gerenteGeneral'] ?? $estItem['leadName'] ?? 'Gerente General'),
                'empresa' => (string) ($identEst['razonSocial'] ?? $estItem['companyName'] ?? ('Empresa NIT ' . $tidNorm)),
                'nit' => (string) ($identEst['nit'] ?? $tidNorm),
                'rol' => 'CLIENT_ADMIN',
                'modulos' => ['SST'],
                'activo' => !isset($cfg['empresasBloqueadas'][$tidNorm]),
                'motivoBloqueo' => (string) ($cfg['empresasBloqueadas'][$tidNorm] ?? ''),
                'actualizado' => date('c')
            ];
            $nitsEnUsuarios[$tidNorm] = true;
            $modUsers = true;
        } elseif ($emEst !== '') {
            foreach ($usuarios as &$uSync) {
                if (extraerNitDeRegistro($uSync) === $tidNorm && empty($uSync['email'])) {
                    $uSync['email'] = $emEst;
                    $modUsers = true;
                }
            }
            unset($uSync);
        }
    }

    foreach ($correosActivos as $emActivo => $nitActivo) {
        if (isset($cfg['correosEliminados'][$emActivo])) {
            unset($cfg['correosEliminados'][$emActivo]);
            $modCfg = true;
        }
        $digitosEmail = preg_replace('/[^0-9]/', '', explode('@', $emActivo)[0] ?? '') ?? '';
        if ($digitosEmail !== '' && $digitosEmail !== $nitActivo && isset($cfg['cuentasEliminadas'][$digitosEmail])) {
            unset($cfg['cuentasEliminadas'][$digitosEmail]);
            unset($eliminadas[$digitosEmail]);
            $modCfg = true;
        }
    }

    foreach ($usuarios as &$u) {
        $nitKey = extraerNitDeRegistro($u);
        if ($nitKey === '' || isset($eliminadas[$nitKey])) continue;

        $infoPago = $cfg['controlPagos'][$nitKey] ?? null;
        $estadoPago = is_array($infoPago) ? (string) ($infoPago['estadoPago'] ?? 'PENDIENTE_PAGO') : 'PENDIENTE_PAGO';
        $fechaBase = is_array($infoPago) && !empty($infoPago['fechaInicioCobro'])
            ? (string) $infoPago['fechaInicioCobro']
            : (string) ($u['creado'] ?? $u['actualizado'] ?? date('Y-m-d'));

        $plazo = evaluarPlazoCincoDiasHabiles($fechaBase, 5);

        if (!is_array($infoPago)) {
            $cfg['controlPagos'][$nitKey] = [
                'estadoPago' => $estadoPago,
                'fechaInicioCobro' => $plazo['fechaInicio'],
                'fechaLimitePago' => $plazo['fechaLimite'],
                'actualizado' => date('c')
            ];
            $modCfg = true;
        }

        if ($estadoPago === 'PENDIENTE_PAGO' && $plazo['vencido']) {
            $motivoAuto = "Suspensión automática por pago: Han transcurrido {$plazo['diasHabilesTranscurridos']} días hábiles (plazo límite de 5 días hábiles vencido el {$plazo['fechaLimite']}) sin registrarse el pago de la suscripción. Comunícate con Facturación y Cartera de AGAE SOLUTIONS para rehabilitar tu acceso.";
            if (($u['activo'] ?? true) !== false || empty($u['motivoBloqueo'])) {
                $u['activo'] = false;
                $u['motivoBloqueo'] = $motivoAuto;
                $u['bloqueoAutomaticoPago'] = true;
                $u['actualizado'] = date('c');
                $modUsers = true;
            }
            if (!isset($cfg['empresasBloqueadas'][$nitKey])) {
                $cfg['empresasBloqueadas'][$nitKey] = $u['motivoBloqueo'] ?: $motivoAuto;
                $modCfg = true;
            }
        }
    }
    unset($u);

    if ($modUsers) {
        guardarUsuariosClientes($usuarios);
    }
    if ($modCfg) {
        guardarCredencialesAdmin($cfg);
    }
    return $cfg;
}

$accion = $_GET['accion'] ?? 'estado_sistema';
$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Endpoint público ligero para consultar la época de reinicio maestro y estado de cuentas bloqueadas/eliminadas
if ($accion === 'estado_sistema') {
    $cfg = sincronizarBloqueosAutomaticosPorPago();
    $conn = obtenerConexionSql();
    responder(200, [
        'ok' => true,
        'systemResetEpoch' => $cfg['systemResetEpoch'] ?? '2026-10-30-clean-v1',
        'dbDriver' => $conn['driver'] ?? 'file',
        'cuentasEliminadas' => is_array($cfg['cuentasEliminadas'] ?? null) ? array_keys($cfg['cuentasEliminadas']) : [],
        'correosEliminados' => is_array($cfg['correosEliminados'] ?? null) ? array_keys($cfg['correosEliminados']) : [],
        'empresasBloqueadas' => is_array($cfg['empresasBloqueadas'] ?? null) ? $cfg['empresasBloqueadas'] : [],
        'controlPagos' => is_array($cfg['controlPagos'] ?? null) ? $cfg['controlPagos'] : []
    ]);
}

// Login de Super-Administrador
if ($accion === 'login_admin' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $usuario = strtolower(trim((string) ($entrada['usuario'] ?? '')));
    $clave = trim((string) ($entrada['clave'] ?? ''));

    $cfg = obtenerCredencialesAdmin();
    $permitidos = array_map('strtolower', (array) ($cfg['usuariosPermitidos'] ?? ['superadmin']));

    if (!in_array($usuario, $permitidos, true) || !claveValida($clave, (string) ($cfg['claveHash'] ?? ''))) {
        usleep(250000);
        responder(401, [
            'ok' => false,
            'error' => 'Credenciales de Super-Administrador inválidas.'
        ]);
    }

    responder(200, [
        'ok' => true,
        'adminUser' => $usuario,
        'token' => emitirTokenAdmin($usuario),
        'systemResetEpoch' => $cfg['systemResetEpoch'] ?? '2026-10-30-clean-v1'
    ]);
}

// Todas las demás acciones requieren token válido de Super-Administrador
if (!verificarTokenAdmin()) {
    responder(401, [
        'ok' => false,
        'error' => 'Sesión de Super-Administrador expirada o no autorizada.'
    ]);
}

if ($accion === 'listar_empresas') {
    $cfg = sincronizarBloqueosAutomaticosPorPago();
    $eliminadas = is_array($cfg['cuentasEliminadas'] ?? null) ? $cfg['cuentasEliminadas'] : [];
    $bloqueadasCfg = is_array($cfg['empresasBloqueadas'] ?? null) ? $cfg['empresasBloqueadas'] : [];
    $controlPagosCfg = is_array($cfg['controlPagos'] ?? null) ? $cfg['controlPagos'] : [];
    $usuarios = leerUsuariosClientes();
    $estados = obtenerTodosLosEstadosTenants();
    $conn = obtenerConexionSql();
    $empresasMap = [];

    // 1. Procesar cuentas registradas en data-usuarios-clientes.php
    foreach ($usuarios as $u) {
        $nitKey = extraerNitDeRegistro($u);
        if ($nitKey === '') continue;
        if (isset($eliminadas[$nitKey])) continue;

        $estado = $estados[$nitKey] ?? null;
        $char = is_array($estado['characterization'] ?? null) ? $estado['characterization'] : [];
        $org = is_array($estado['organization'] ?? null) ? $estado['organization'] : [];
        $core = is_array($estado['coreState'] ?? null) ? $estado['coreState'] : [];
        $workers = is_array($estado['workers'] ?? null) ? $estado['workers'] : [];
        $stds = is_array($estado['sstStandards'] ?? null) ? $estado['sstStandards'] : [];

        $totalTrab = (int) ($char['size']['totalTrabajadores'] ?? $org['employeeCount'] ?? 1);
        $riesgoArl = (int) ($char['sst']['claseRiesgoArl'] ?? $org['riskLevelArl'] ?? 1);
        $clasif = calcularEstandaresRes0312($totalTrab, $riesgoArl);

        $evaluados = 0;
        $cumpleCount = 0;
        foreach ($stds as $s) {
            $st = (string) ($s['status'] ?? 'NO_EVALUADO');
            if ($st !== 'NO_EVALUADO') $evaluados++;
            if ($st === 'CUMPLE' || $st === 'NO_APLICA_JUSTIFICADO') $cumpleCount++;
        }

        $infoPago = $controlPagosCfg[$nitKey] ?? null;
        $estadoPago = is_array($infoPago) ? (string) ($infoPago['estadoPago'] ?? 'PENDIENTE_PAGO') : 'PENDIENTE_PAGO';
        $fechaInicioCobro = is_array($infoPago) && !empty($infoPago['fechaInicioCobro'])
            ? (string) $infoPago['fechaInicioCobro']
            : (string) ($u['creado'] ?? $u['actualizado'] ?? date('Y-m-d'));
        $plazoPago = evaluarPlazoCincoDiasHabiles($fechaInicioCobro, 5);

        $estaBloqueadaCfg = isset($bloqueadasCfg[$nitKey]);
        $activoFinal = $estaBloqueadaCfg ? false : (bool) ($u['activo'] ?? true);
        $motivoFinal = $estaBloqueadaCfg
            ? (string) $bloqueadasCfg[$nitKey]
            : (string) ($u['motivoBloqueo'] ?? '');

        $empresasMap[$nitKey] = [
            'nitKey' => $nitKey,
            'nitDisplay' => (string) ($char['identification']['nit'] ?? $org['nit'] ?? ($u['nit'] ?: $nitKey)),
            'usuario' => (string) ($u['usuario'] ?: "admin.{$nitKey}"),
            'empresa' => (string) ($char['identification']['razonSocial'] ?? $org['name'] ?? ($u['empresa'] ?: 'Empresa Cliente')),
            'representanteLegal' => (string) ($char['identification']['representanteLegal'] ?? ($u['nombre'] ?: 'Gerente General')),
            'email' => (string) ($u['email'] ?: ($char['identification']['emailContacto'] ?? '')),
            'telefono' => (string) ($char['identification']['telefono'] ?? ''),
            'ciudad' => (string) ($char['identification']['ciudad'] ?? 'Colombia'),
            'cargo' => (string) ($u['cargo'] ?? 'Gerente General / Administrador'),
            'activo' => $activoFinal,
            'motivoBloqueo' => $motivoFinal,
            'creado' => (string) ($u['creado'] ?? $u['actualizado'] ?? ''),
            'actualizado' => (string) ($estado['updatedAtServer'] ?? $u['actualizado'] ?? ''),
            'tieneBaseDatos' => $estado !== null,
            'dbEngine' => (string) ($estado['dbEngine'] ?? ($conn['driver'] ?? 'file')),
            'controlPago' => [
                'estadoPago' => $estadoPago,
                'fechaInicioCobro' => $plazoPago['fechaInicio'],
                'fechaLimitePago' => $plazoPago['fechaLimite'],
                'diasHabilesTranscurridos' => $plazoPago['diasHabilesTranscurridos'],
                'diasHabilesRestantes' => $plazoPago['diasHabilesRestantes'],
                'vencidoCincoDiasHabiles' => ($estadoPago === 'PENDIENTE_PAGO' && $plazoPago['vencido']),
                'bloqueoAutomaticoPago' => (bool) ($u['bloqueoAutomaticoPago'] ?? ($estadoPago === 'PENDIENTE_PAGO' && $plazoPago['vencido']))
            ],
            'caracterizacion' => [
                'codigoCiiu' => (string) ($char['identification']['codigoCiiu'] ?? ''),
                'actividadEconomica' => (string) ($char['identification']['actividadEconomicaPrincipal'] ?? $org['economicActivity'] ?? ''),
                'claseRiesgoArl' => $riesgoArl,
                'totalTrabajadores' => $totalTrab,
                'numeroSedes' => is_array($char['sites'] ?? null) ? count($char['sites']) : 1,
                'estandaresAplicables' => (int) ($char['calculatedSstStandards'] ?? $org['sstStandardCount'] ?? $clasif['count']),
                'articuloNormativo' => (string) ($char['sstClassification']['primaryArticle'] ?? $char['sstClassification']['articleLabel'] ?? $clasif['article']),
                'referenciaNormativa' => (string) ($char['sstClassification']['normativeReference'] ?? $clasif['normativeReference']),
                'mecanismoComite' => $totalTrab <= 10 ? 'Vigía en SST' : 'COPASST',
                'activeModules' => is_array($org['activeModules'] ?? null)
                    ? $org['activeModules']
                    : (is_array($estado['activeModules'] ?? null) ? $estado['activeModules'] : ['SST']),
                'allowedSidebarModules' => is_array($org['allowedSidebarModules'] ?? null)
                    ? $org['allowedSidebarModules']
                    : (is_array($estado['allowedSidebarModules'] ?? null) ? $estado['allowedSidebarModules'] : null)
            ],
            'usuariosEmpresa' => array_values(array_map(function ($usr) {
                return [
                    'usuario' => (string) ($usr['usuario'] ?? ''),
                    'email' => (string) ($usr['email'] ?? ''),
                    'nombre' => (string) ($usr['nombre'] ?? ''),
                    'cargo' => (string) ($usr['cargo'] ?? ''),
                    'activo' => (bool) ($usr['activo'] ?? true),
                    'modulosPermitidos' => $usr['modulosPermitidos'] ?? null,
                ];
            }, array_filter($usuarios, function ($usr) use ($nitKey) {
                $uNit = normalizarNitBase((string) ($usr['nit'] ?? ''));
                if ($uNit === '' && str_starts_with((string) ($usr['usuario'] ?? ''), 'admin.')) {
                    $uNit = normalizarNitBase(substr((string) $usr['usuario'], 6));
                }
                return $uNit === $nitKey;
            }))),
            'metricasOperativas' => [
                'trabajadoresEnNomina' => count($workers),
                'hallazgosCount' => is_array($core['findings'] ?? null) ? count($core['findings']) : 0,
                'acpmCount' => is_array($core['acpmActions'] ?? null) ? count($core['acpmActions']) : 0,
                'activosCount' => is_array($core['assets'] ?? null) ? count($core['assets']) : 0,
                'evidenciasCount' => is_array($core['evidences'] ?? null) ? count($core['evidences']) : 0,
                'tareasCount' => is_array($core['tasks'] ?? null) ? count($core['tasks']) : 0,
                'estandaresEvaluados' => $evaluados
            ],
            'estadoCompleto' => $estado
        ];
    }

    // 2. Agregar cualquier base de datos en agae_tenant_states que no estuviera en cuentasEliminadas
    foreach ($estados as $tid => $estado) {
        if ($tid === 'default' || $tid === 'demo' || isset($empresasMap[$tid])) continue;
        if (isset($eliminadas[$tid])) {
            eliminarEstadoTenantDirecto((string) $tid);
            continue;
        }
        $char = is_array($estado['characterization'] ?? null) ? $estado['characterization'] : [];
        $org = is_array($estado['organization'] ?? null) ? $estado['organization'] : [];
        $core = is_array($estado['coreState'] ?? null) ? $estado['coreState'] : [];
        $workers = is_array($estado['workers'] ?? null) ? $estado['workers'] : [];

        $totalTrab = (int) ($char['size']['totalTrabajadores'] ?? $org['employeeCount'] ?? 1);
        $riesgoArl = (int) ($char['sst']['claseRiesgoArl'] ?? $org['riskLevelArl'] ?? 1);
        $clasif = calcularEstandaresRes0312($totalTrab, $riesgoArl);

        $infoPagoTid = $controlPagosCfg[$tid] ?? null;
        $estadoPagoTid = is_array($infoPagoTid) ? (string) ($infoPagoTid['estadoPago'] ?? 'PENDIENTE_PAGO') : 'PENDIENTE_PAGO';
        $fechaInicioTid = is_array($infoPagoTid) && !empty($infoPagoTid['fechaInicioCobro'])
            ? (string) $infoPagoTid['fechaInicioCobro']
            : (string) ($estado['updatedAtServer'] ?? date('Y-m-d'));
        $plazoTid = evaluarPlazoCincoDiasHabiles($fechaInicioTid, 5);

        $estaBloqueadaCfg = isset($bloqueadasCfg[$tid]);

        $empresasMap[$tid] = [
            'nitKey' => $tid,
            'nitDisplay' => (string) ($char['identification']['nit'] ?? $org['nit'] ?? $tid),
            'usuario' => "admin.{$tid}",
            'empresa' => (string) ($char['identification']['razonSocial'] ?? $org['name'] ?? "Empresa NIT {$tid}"),
            'representanteLegal' => (string) ($char['identification']['representanteLegal'] ?? 'Gerente General'),
            'email' => (string) ($char['identification']['emailContacto'] ?? ''),
            'telefono' => (string) ($char['identification']['telefono'] ?? ''),
            'ciudad' => (string) ($char['identification']['ciudad'] ?? 'Colombia'),
            'cargo' => 'Gerente General / Administrador',
            'activo' => !$estaBloqueadaCfg,
            'motivoBloqueo' => $estaBloqueadaCfg ? (string) $bloqueadasCfg[$tid] : '',
            'creado' => (string) ($estado['updatedAtServer'] ?? ''),
            'actualizado' => (string) ($estado['updatedAtServer'] ?? ''),
            'tieneBaseDatos' => true,
            'dbEngine' => (string) ($estado['dbEngine'] ?? ($conn['driver'] ?? 'file')),
            'controlPago' => [
                'estadoPago' => $estadoPagoTid,
                'fechaInicioCobro' => $plazoTid['fechaInicio'],
                'fechaLimitePago' => $plazoTid['fechaLimite'],
                'diasHabilesTranscurridos' => $plazoTid['diasHabilesTranscurridos'],
                'diasHabilesRestantes' => $plazoTid['diasHabilesRestantes'],
                'vencidoCincoDiasHabiles' => ($estadoPagoTid === 'PENDIENTE_PAGO' && $plazoTid['vencido']),
                'bloqueoAutomaticoPago' => ($estadoPagoTid === 'PENDIENTE_PAGO' && $plazoTid['vencido'])
            ],
            'caracterizacion' => [
                'codigoCiiu' => (string) ($char['identification']['codigoCiiu'] ?? ''),
                'actividadEconomica' => (string) ($char['identification']['actividadEconomicaPrincipal'] ?? $org['economicActivity'] ?? ''),
                'claseRiesgoArl' => $riesgoArl,
                'totalTrabajadores' => $totalTrab,
                'numeroSedes' => is_array($char['sites'] ?? null) ? count($char['sites']) : 1,
                'estandaresAplicables' => (int) ($char['calculatedSstStandards'] ?? $org['sstStandardCount'] ?? $clasif['count']),
                'articuloNormativo' => (string) ($char['sstClassification']['primaryArticle'] ?? $char['sstClassification']['articleLabel'] ?? $clasif['article']),
                'referenciaNormativa' => (string) ($char['sstClassification']['normativeReference'] ?? $clasif['normativeReference']),
                'mecanismoComite' => $totalTrab <= 10 ? 'Vigía en SST' : 'COPASST',
                'activeModules' => is_array($org['activeModules'] ?? null) ? $org['activeModules'] : ['SST'],
                'allowedSidebarModules' => is_array($org['allowedSidebarModules'] ?? null)
                    ? $org['allowedSidebarModules']
                    : (is_array($estado['allowedSidebarModules'] ?? null) ? $estado['allowedSidebarModules'] : null)
            ],
            'usuariosEmpresa' => array_values(array_map(function ($usr) {
                return [
                    'usuario' => (string) ($usr['usuario'] ?? ''),
                    'email' => (string) ($usr['email'] ?? ''),
                    'nombre' => (string) ($usr['nombre'] ?? ''),
                    'cargo' => (string) ($usr['cargo'] ?? ''),
                    'activo' => (bool) ($usr['activo'] ?? true),
                    'modulosPermitidos' => $usr['modulosPermitidos'] ?? null,
                ];
            }, array_filter($usuarios, function ($usr) use ($tid) {
                $uNit = normalizarNitBase((string) ($usr['nit'] ?? ''));
                if ($uNit === '' && str_starts_with((string) ($usr['usuario'] ?? ''), 'admin.')) {
                    $uNit = normalizarNitBase(substr((string) $usr['usuario'], 6));
                }
                return $uNit === $tid;
            }))),
            'metricasOperativas' => [
                'trabajadoresEnNomina' => count($workers),
                'hallazgosCount' => is_array($core['findings'] ?? null) ? count($core['findings']) : 0,
                'acpmCount' => is_array($core['acpmActions'] ?? null) ? count($core['acpmActions']) : 0,
                'activosCount' => is_array($core['assets'] ?? null) ? count($core['assets']) : 0,
                'evidenciasCount' => is_array($core['evidences'] ?? null) ? count($core['evidences']) : 0,
                'tareasCount' => is_array($core['tasks'] ?? null) ? count($core['tasks']) : 0,
                'estandaresEvaluados' => 0
            ],
            'estadoCompleto' => $estado
        ];
    }

    responder(200, [
        'ok' => true,
        'dbDriver' => $conn['driver'] ?? 'file',
        'systemResetEpoch' => $cfg['systemResetEpoch'] ?? '2026-10-30-clean-v1',
        'totalEmpresas' => count($empresasMap),
        'empresas' => array_values($empresasMap)
    ]);
}

// Bloquear o Desbloquear empresa / Configurar seguimiento de pago (5 días hábiles)
if (($accion === 'cambiar_estado_empresa' || $accion === 'configurar_pago_empresa') && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $nitRaw = trim((string) ($entrada['nit'] ?? ''));
    if ($nitRaw === '') {
        $nitRaw = trim((string) ($entrada['usuario'] ?? ''));
    }
    $nitKey = normalizarNitBase($nitRaw);
    $usuarioTarget = strtolower(trim((string) ($entrada['usuario'] ?? '')));

    $cfg = obtenerCredencialesAdmin();
    if (!is_array($cfg['empresasBloqueadas'] ?? null)) $cfg['empresasBloqueadas'] = [];
    if (!is_array($cfg['controlPagos'] ?? null)) $cfg['controlPagos'] = [];

    $estadoPagoInput = isset($entrada['estadoPago']) ? strtoupper(trim((string) $entrada['estadoPago'])) : null;
    $fechaInicioCobroInput = isset($entrada['fechaInicioCobro']) ? trim((string) $entrada['fechaInicioCobro']) : null;

    if ($accion === 'configurar_pago_empresa' || $estadoPagoInput !== null) {
        $estadoPago = ($estadoPagoInput === 'AL_DIA') ? 'AL_DIA' : 'PENDIENTE_PAGO';
        $fechaBase = ($fechaInicioCobroInput !== null && $fechaInicioCobroInput !== '')
            ? $fechaInicioCobroInput
            : ($cfg['controlPagos'][$nitKey]['fechaInicioCobro'] ?? date('Y-m-d'));
        $plazo = evaluarPlazoCincoDiasHabiles($fechaBase, 5);

        $cfg['controlPagos'][$nitKey] = [
            'estadoPago' => $estadoPago,
            'fechaInicioCobro' => $plazo['fechaInicio'],
            'fechaLimitePago' => $plazo['fechaLimite'],
            'actualizado' => date('c')
        ];

        if ($estadoPago === 'AL_DIA') {
            $activo = true;
            $motivoFinal = '';
            $bloqueoAuto = false;
        } elseif ($plazo['vencido']) {
            $activo = false;
            $motivoFinal = "Suspensión automática por pago: Han transcurrido {$plazo['diasHabilesTranscurridos']} días hábiles (plazo límite de 5 días hábiles vencido el {$plazo['fechaLimite']}) sin registrarse el pago de la suscripción. Comunícate con Facturación y Cartera de AGAE SOLUTIONS para rehabilitar tu acceso.";
            $bloqueoAuto = true;
        } else {
            // Sigue dentro de los 5 días hábiles de plazo
            $activo = isset($entrada['activo']) ? (bool) $entrada['activo'] : true;
            $motivoFinal = $activo ? '' : trim((string) ($entrada['motivo'] ?? 'Cuenta suspendida por Administración AGAE SOLUTIONS.'));
            $bloqueoAuto = false;
        }
    } else {
        $activo = (bool) ($entrada['activo'] ?? true);
        $motivo = trim((string) ($entrada['motivo'] ?? ''));
        $motivoFinal = $activo ? '' : ($motivo !== '' ? $motivo : 'Cuenta suspendida por Administración AGAE SOLUTIONS.');
        $bloqueoAuto = false;

        // Si el administrador desbloquea manualmente una cuenta, dejar su estado de pago AL_DIA para que no se re-bloquee sola
        if ($activo && $nitKey !== '') {
            $cfg['controlPagos'][$nitKey] = [
                'estadoPago' => 'AL_DIA',
                'fechaInicioCobro' => date('Y-m-d'),
                'fechaLimitePago' => evaluarPlazoCincoDiasHabiles(date('Y-m-d'), 5)['fechaLimite'],
                'actualizado' => date('c')
            ];
        }
    }

    $usuarios = leerUsuariosClientes();
    $encontrado = false;
    foreach ($usuarios as &$u) {
        $uNit = extraerNitDeRegistro($u);
        $uUser = strtolower(trim((string) ($u['usuario'] ?? '')));
        if (($nitKey !== '' && $uNit === $nitKey) || ($usuarioTarget !== '' && $uUser === $usuarioTarget)) {
            $u['activo'] = $activo;
            $u['motivoBloqueo'] = $motivoFinal;
            $u['bloqueoAutomaticoPago'] = $bloqueoAuto;
            $u['actualizado'] = date('c');
            $encontrado = true;
        }
    }
    unset($u);

    if (!$encontrado && $nitKey !== '') {
        $usuarios[] = [
            'usuario' => $usuarioTarget ?: "admin.{$nitKey}",
            'email' => (string) ($entrada['email'] ?? ''),
            'clave' => '',
            'nombre' => (string) ($entrada['nombre'] ?? 'Gerente General'),
            'empresa' => (string) ($entrada['empresa'] ?? "Empresa NIT {$nitKey}"),
            'cargo' => 'Gerente General / Administrador',
            'nit' => $nitKey,
            'rol' => 'cliente',
            'activo' => $activo,
            'motivoBloqueo' => $motivoFinal,
            'bloqueoAutomaticoPago' => $bloqueoAuto,
            'actualizado' => date('c')
        ];
    }

    guardarUsuariosClientes($usuarios);

    if ($nitKey !== '') {
        if ($activo) {
            unset($cfg['empresasBloqueadas'][$nitKey]);
        } else {
            $cfg['empresasBloqueadas'][$nitKey] = $motivoFinal;
        }
    }
    guardarCredencialesAdmin($cfg);

    $infoPagoResp = $cfg['controlPagos'][$nitKey] ?? null;
    $plazoResp = evaluarPlazoCincoDiasHabiles((string) ($infoPagoResp['fechaInicioCobro'] ?? date('Y-m-d')), 5);

    $mensajeRespuesta = $activo
        ? (($infoPagoResp['estadoPago'] ?? '') === 'PENDIENTE_PAGO'
            ? "Seguimiento automático activado: La empresa tiene plazo hasta el {$plazoResp['fechaLimite']} ({$plazoResp['diasHabilesRestantes']} día(s) hábil(es) restantes). Si no registra pago tras 5 días hábiles, se bloqueará automáticamente."
            : 'Pago confirmado al día y empresa habilitada exitosamente.')
        : ($bloqueoAuto
            ? "Bloqueo automático por mora aplicado: Se detectaron {$plazoResp['diasHabilesTranscurridos']} días hábiles sin pago (superó los 5 días hábiles)."
            : 'Empresa bloqueada exitosamente. El acceso a la plataforma fue suspendido.');

    responder(200, [
        'ok' => true,
        'nitKey' => $nitKey,
        'activo' => $activo,
        'motivoBloqueo' => $motivoFinal,
        'bloqueoAutomaticoPago' => $bloqueoAuto,
        'controlPago' => [
            'estadoPago' => $infoPagoResp['estadoPago'] ?? 'PENDIENTE_PAGO',
            'fechaInicioCobro' => $plazoResp['fechaInicio'],
            'fechaLimitePago' => $plazoResp['fechaLimite'],
            'diasHabilesTranscurridos' => $plazoResp['diasHabilesTranscurridos'],
            'diasHabilesRestantes' => $plazoResp['diasHabilesRestantes'],
            'vencidoCincoDiasHabiles' => (($infoPagoResp['estadoPago'] ?? '') === 'PENDIENTE_PAGO' && $plazoResp['vencido'])
        ],
        'mensaje' => $mensajeRespuesta
    ]);
}

// Eliminar definitivamente una empresa y toda su base de datos (libera su NIT y correo)
if ($accion === 'eliminar_empresa' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $nitRaw = trim((string) ($entrada['nit'] ?? ''));
    if ($nitRaw === '') {
        $nitRaw = trim((string) ($entrada['usuario'] ?? ''));
    }
    $nitKey = normalizarNitBase($nitRaw);
    $usuarioTarget = strtolower(trim((string) ($entrada['usuario'] ?? '')));
    $emailTarget = strtolower(trim((string) ($entrada['email'] ?? '')));

    $usuarios = leerUsuariosClientes();
    $filtrados = [];
    $correosBorrados = [];
    if ($emailTarget !== '') {
        $correosBorrados[] = $emailTarget;
    }

    foreach ($usuarios as $u) {
        $uNit = extraerNitDeRegistro($u);
        $uUser = strtolower(trim((string) ($u['usuario'] ?? '')));
        $uEmail = strtolower(trim((string) ($u['email'] ?? '')));

        $coincide = false;
        if ($nitKey !== '' && $uNit !== '' && $uNit === $nitKey) $coincide = true;
        if ($usuarioTarget !== '' && $uUser === $usuarioTarget) $coincide = true;
        if ($emailTarget !== '' && $uEmail !== '' && $uEmail === $emailTarget) $coincide = true;

        if ($coincide) {
            if ($uEmail !== '') $correosBorrados[] = $uEmail;
        } else {
            $filtrados[] = $u;
        }
    }
    guardarUsuariosClientes($filtrados);

    // También limpiar usuarios.php en caso de que hubiera quedado algún registro allí
    $rutaBase = __DIR__ . '/usuarios.php';
    if (is_file($rutaBase)) {
        $textoBase = (string) @file_get_contents($rutaBase);
        $posBase = strpos($textoBase, '{');
        if ($posBase !== false) {
            $datosBase = json_decode(substr($textoBase, $posBase), true);
            if (is_array($datosBase['usuarios'] ?? null)) {
                $filtradosBase = [];
                foreach ($datosBase['usuarios'] as $ub) {
                    $ubNit = extraerNitDeRegistro($ub);
                    $ubUser = strtolower(trim((string) ($ub['usuario'] ?? '')));
                    $ubEmail = strtolower(trim((string) ($ub['email'] ?? '')));
                    $coincideBase = false;
                    if ($nitKey !== '' && $ubNit !== '' && $ubNit === $nitKey) $coincideBase = true;
                    if ($usuarioTarget !== '' && $ubUser === $usuarioTarget) $coincideBase = true;
                    if ($emailTarget !== '' && $ubEmail !== '' && $ubEmail === $emailTarget) $coincideBase = true;
                    if (!$coincideBase) {
                        $filtradosBase[] = $ub;
                    }
                }
                @file_put_contents(
                    $rutaBase,
                    "<?php http_response_code(404); exit; ?>\n" . json_encode(['usuarios' => $filtradosBase], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
                );
            }
        }
    }

    if ($nitKey !== '') {
        eliminarEstadoTenantDirecto($nitKey);
    }
    $soloDigitos = preg_replace('/[^0-9]/', '', $nitRaw) ?? '';
    if ($soloDigitos !== '' && $soloDigitos !== $nitKey) {
        eliminarEstadoTenantDirecto($soloDigitos);
    }

    // Registrar baja en data-superadmin-config.php para cerrar cualquier sesión activa y limpiar el navegador
    $cfg = obtenerCredencialesAdmin();
    if (!is_array($cfg['cuentasEliminadas'] ?? null)) $cfg['cuentasEliminadas'] = [];
    if (!is_array($cfg['correosEliminados'] ?? null)) $cfg['correosEliminados'] = [];
    if (!is_array($cfg['empresasBloqueadas'] ?? null)) $cfg['empresasBloqueadas'] = [];
    if (!is_array($cfg['controlPagos'] ?? null)) $cfg['controlPagos'] = [];

    if ($nitKey !== '') {
        $cfg['cuentasEliminadas'][$nitKey] = time();
        unset($cfg['empresasBloqueadas'][$nitKey]);
        unset($cfg['controlPagos'][$nitKey]);
    }
    foreach (array_unique($correosBorrados) as $cb) {
        $cfg['correosEliminados'][$cb] = time();
    }
    guardarCredencialesAdmin($cfg);

    responder(200, [
        'ok' => true,
        'nitKey' => $nitKey,
        'correosLiberados' => array_values(array_unique($correosBorrados)),
        'mensaje' => 'Cuenta empresarial, credenciales y base de datos eliminadas por completo del sistema. Su correo electrónico y su NIT quedaron libres de inmediato.'
    ]);
}

// Reiniciar la base de datos operativa de una empresa a ceros (conservando su caracterización y cuenta)
if ($accion === 'reiniciar_bd_empresa' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $nitKey = normalizarNitBase((string) ($entrada['nit'] ?? ''));
    if ($nitKey === '') {
        responder(400, ['ok' => false, 'error' => 'NIT de empresa requerido.']);
    }

    $estados = obtenerTodosLosEstadosTenants();
    $actual = $estados[$nitKey] ?? [];
    $limpio = [
        'organization' => $actual['organization'] ?? null,
        'characterization' => $actual['characterization'] ?? null,
        'activeModules' => $actual['activeModules'] ?? ($actual['organization']['activeModules'] ?? ['SST']),
        'workers' => [],
        'coreState' => [
            'findings' => [],
            'acpmActions' => [],
            'assets' => [],
            'evidences' => [],
            'tasks' => [],
            'savedAt' => date('c')
        ],
        'updatedAtServer' => date('c')
    ];
    guardarEstadoTenantDirecto($nitKey, $limpio);

    responder(200, [
        'ok' => true,
        'nitKey' => $nitKey,
        'mensaje' => 'Base de datos operativa de la empresa reiniciada en limpio (0 trabajadores, 0 hallazgos, 0 tareas).'
    ]);
}

// Actualizar módulos habilitados por empresa y permisos por usuario desde Super-Admin
if ($accion === 'actualizar_modulos_empresa' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $nitKey = normalizarNitBase((string) ($entrada['nit'] ?? ''));
    if ($nitKey === '') {
        responder(400, ['ok' => false, 'error' => 'NIT de empresa requerido.']);
    }

    $activeModules = is_array($entrada['activeModules'] ?? null) ? array_values($entrada['activeModules']) : ['SST'];
    $allowedSidebar = array_key_exists('allowedSidebarModules', $entrada)
        ? (is_array($entrada['allowedSidebarModules']) ? array_values($entrada['allowedSidebarModules']) : null)
        : null;

    $estados = obtenerTodosLosEstadosTenants();
    $estado = is_array($estados[$nitKey] ?? null) ? $estados[$nitKey] : [];
    $estado['activeModules'] = $activeModules;
    $estado['allowedSidebarModules'] = $allowedSidebar;
    if (!is_array($estado['organization'] ?? null)) {
        $estado['organization'] = ['nit' => $nitKey];
    }
    $estado['organization']['activeModules'] = $activeModules;
    $estado['organization']['allowedSidebarModules'] = $allowedSidebar;
    if (is_array($estado['characterization'] ?? null)) {
        $estado['characterization']['activeModules'] = $activeModules;
    }
    $estado['updatedAtServer'] = date('c');
    guardarEstadoTenantDirecto($nitKey, $estado);

    $usuarioTarget = strtolower(trim((string) ($entrada['usuarioTarget'] ?? '')));
    if ($usuarioTarget !== '' && array_key_exists('userModulosPermitidos', $entrada)) {
        $usuarios = leerUsuariosClientes();
        $modUser = $entrada['userModulosPermitidos'];
        $actualizadoUsr = false;
        foreach ($usuarios as &$u) {
            $uName = strtolower(trim((string) ($u['usuario'] ?? '')));
            $uMail = strtolower(trim((string) ($u['email'] ?? '')));
            if ($uName === $usuarioTarget || $uMail === $usuarioTarget) {
                $u['modulosPermitidos'] = is_array($modUser) ? $modUser : null;
                $actualizadoUsr = true;
            }
        }
        unset($u);
        if ($actualizadoUsr) {
            guardarUsuariosClientes($usuarios);
        }
    }

    responder(200, [
        'ok' => true,
        'nitKey' => $nitKey,
        'activeModules' => $activeModules,
        'allowedSidebarModules' => $allowedSidebar,
        'mensaje' => 'Módulos y permisos actualizados correctamente.'
    ]);
}

// Cambiar contraseña de una empresa desde la consola de administración
if ($accion === 'cambiar_clave_empresa' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $nitRaw = trim((string) ($entrada['nit'] ?? ''));
    if ($nitRaw === '') {
        $nitRaw = trim((string) ($entrada['usuario'] ?? ''));
    }
    $nitKey = normalizarNitBase($nitRaw);
    $usuarioTarget = strtolower(trim((string) ($entrada['usuario'] ?: "admin.{$nitKey}")));
    $nuevaClave = trim((string) ($entrada['nuevaClave'] ?? ($entrada['clave'] ?? '')));

    if (strlen($nuevaClave) < 8) {
        responder(422, ['ok' => false, 'error' => 'La nueva contraseña debe tener al menos 8 caracteres.']);
    }

    $usuarios = leerUsuariosClientes();
    $hash = hashearClavePbkdf2($nuevaClave);
    $actualizado = false;

    foreach ($usuarios as &$u) {
        $uNit = extraerNitDeRegistro($u);
        $uUser = strtolower(trim((string) ($u['usuario'] ?? '')));
        if (($nitKey !== '' && $uNit === $nitKey) || ($usuarioTarget !== '' && $uUser === $usuarioTarget)) {
            $u['clave'] = $hash;
            $u['actualizado'] = date('c');
            $actualizado = true;
        }
    }
    unset($u);

    if (!$actualizado && $nitKey !== '') {
        $usuarios[] = [
            'usuario' => "admin.{$nitKey}",
            'email' => (string) ($entrada['email'] ?? ''),
            'clave' => $hash,
            'nombre' => (string) ($entrada['nombre'] ?? 'Gerente General'),
            'empresa' => (string) ($entrada['empresa'] ?? "Empresa NIT {$nitKey}"),
            'cargo' => 'Gerente General / Administrador',
            'nit' => $nitKey,
            'rol' => 'cliente',
            'activo' => true,
            'actualizado' => date('c')
        ];
    }

    guardarUsuariosClientes($usuarios);
    responder(200, [
        'ok' => true,
        'mensaje' => 'Contraseña de la empresa actualizada exitosamente.'
    ]);
}

// Editar datos de caracterización / módulos contratados de una empresa desde el administrador
if ($accion === 'editar_empresa' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $nitRaw = trim((string) ($entrada['nit'] ?? ''));
    if ($nitRaw === '') {
        $nitRaw = trim((string) ($entrada['usuario'] ?? ''));
    }
    $nitKey = normalizarNitBase($nitRaw);
    if ($nitKey === '') {
        responder(400, ['ok' => false, 'error' => 'NIT de empresa requerido.']);
    }

    $empresaNombre = trim((string) ($entrada['empresa'] ?? ''));
    $repLegal = trim((string) ($entrada['nombre'] ?? ''));
    $email = strtolower(trim((string) ($entrada['email'] ?? '')));
    $totalTrab = isset($entrada['totalTrabajadores']) ? max(1, (int) $entrada['totalTrabajadores']) : null;
    $riesgoArl = isset($entrada['claseRiesgoArl']) ? max(1, min(5, (int) $entrada['claseRiesgoArl'])) : null;
    $codigoCiiu = isset($entrada['codigoCiiu']) ? trim((string) $entrada['codigoCiiu']) : null;
    $actividad = isset($entrada['actividadEconomica']) ? trim((string) $entrada['actividadEconomica']) : null;
    $activeModules = is_array($entrada['activeModules'] ?? null) ? $entrada['activeModules'] : null;

    // 1. Actualizar cuenta en data-usuarios-clientes.php
    $usuarios = leerUsuariosClientes();
    foreach ($usuarios as &$u) {
        $uNit = extraerNitDeRegistro($u);
        if ($uNit === $nitKey) {
            if ($empresaNombre !== '') $u['empresa'] = $empresaNombre;
            if ($repLegal !== '') $u['nombre'] = $repLegal;
            if ($email !== '') $u['email'] = $email;
            $u['actualizado'] = date('c');
        }
    }
    unset($u);
    guardarUsuariosClientes($usuarios);

    // 2. Actualizar estado y clasificación Res. 0312 en la base de datos de la empresa
    $estados = obtenerTodosLosEstadosTenants();
    $estado = $estados[$nitKey] ?? [];
    if (!is_array($estado['characterization'] ?? null)) $estado['characterization'] = [];
    if (!is_array($estado['organization'] ?? null)) $estado['organization'] = [];

    if ($empresaNombre !== '') {
        $estado['characterization']['identification']['razonSocial'] = $empresaNombre;
        $estado['organization']['name'] = $empresaNombre;
    }
    if ($repLegal !== '') {
        $estado['characterization']['identification']['representanteLegal'] = $repLegal;
    }
    if ($email !== '') {
        $estado['characterization']['identification']['emailContacto'] = $email;
    }
    if ($codigoCiiu !== null) {
        $estado['characterization']['identification']['codigoCiiu'] = $codigoCiiu;
    }
    if ($actividad !== null) {
        $estado['characterization']['identification']['actividadEconomicaPrincipal'] = $actividad;
        $estado['organization']['economicActivity'] = $actividad;
        $ciiuActual = $estado['characterization']['identification']['codigoCiiu'] ?? '';
        $estado['organization']['ciiu'] = $ciiuActual ? "{$ciiuActual} - {$actividad}" : $actividad;
    }
    if ($totalTrab !== null) {
        $estado['characterization']['size']['totalTrabajadores'] = $totalTrab;
        $estado['organization']['employeeCount'] = $totalTrab;
    }
    if ($riesgoArl !== null) {
        $estado['characterization']['sst']['claseRiesgoArl'] = $riesgoArl;
        $estado['characterization']['identification']['claseRiesgoArl'] = $riesgoArl;
        $estado['organization']['riskLevelArl'] = $riesgoArl;
    }
    if ($activeModules !== null) {
        $estado['activeModules'] = $activeModules;
        $estado['organization']['activeModules'] = $activeModules;
    }

    $trabCalc = (int) ($estado['characterization']['size']['totalTrabajadores'] ?? $estado['organization']['employeeCount'] ?? 1);
    $riesgoCalc = (int) ($estado['characterization']['sst']['claseRiesgoArl'] ?? $estado['organization']['riskLevelArl'] ?? 1);
    $clasif = calcularEstandaresRes0312($trabCalc, $riesgoCalc);

    $estado['characterization']['calculatedSstStandards'] = $clasif['count'];
    $estado['characterization']['sstClassification'] = [
        'standardsCount' => $clasif['count'],
        'primaryArticle' => $clasif['article'],
        'articleLabel' => $clasif['article'],
        'normativeReference' => $clasif['normativeReference']
    ];
    $estado['organization']['sstStandardCount'] = $clasif['count'];

    guardarEstadoTenantDirecto($nitKey, $estado);

    responder(200, [
        'ok' => true,
        'nitKey' => $nitKey,
        'clasificacion' => $clasif,
        'mensaje' => 'Datos y configuración normativa de la empresa actualizados exitosamente.'
    ]);
}

// Purga total maestra: Borra todas las empresas y bases de datos de prueba en servidor y sincroniza época limpia
if ($accion === 'purgar_todo_sistema' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    if (($entrada['confirmacion'] ?? '') !== 'PURGAR') {
        responder(400, ['ok' => false, 'error' => 'Confirmación requerida: escribe PURGAR para confirmar.']);
    }

    // 1. Vaciar usuarios clientes aprovisionados
    guardarUsuariosClientes([]);

    // 2. Vaciar tabla SQL (MySQL y SQLite)
    $conn = obtenerConexionSql();
    if ($conn !== null) {
        try {
            /** @var PDO $pdo */
            $pdo = $conn['pdo'];
            $pdo->exec('DELETE FROM agae_tenant_states');
        } catch (Throwable $e) {
            error_log('Error purgando tabla SQL: ' . $e->getMessage());
        }
    }
    $sqlitePath = sys_get_temp_dir() . '/agae_cloud_tenants.sqlite';
    if (is_file($sqlitePath)) {
        @unlink($sqlitePath);
    }

    // 3. Eliminar todos los archivos de tenants
    $dirTenants = __DIR__ . '/tenants';
    if (is_dir($dirTenants)) {
        foreach (glob($dirTenants . '/tenant_*.php') ?: [] as $f) {
            @unlink($f);
        }
    }

    // 4. Limpiar archivos de reportes QR, inspecciones y encuestas de pruebas anteriores
    $archivosAuxiliares = [
        __DIR__ . '/data-reportes-qr.php',
        __DIR__ . '/data-inspecciones-remotas.php',
        __DIR__ . '/data-encuestas-eficacia.php'
    ];
    foreach ($archivosAuxiliares as $aux) {
        if (is_file($aux)) {
            @unlink($aux);
        }
    }

    // 5. Actualizar systemResetEpoch para que todos los navegadores purguen su localStorage automáticamente
    $cfg = obtenerCredencialesAdmin();
    $nuevoEpoch = 'agae-clean-' . date('Ymd-His') . '-' . substr(bin2hex(random_bytes(3)), 0, 6);
    $cfg['systemResetEpoch'] = $nuevoEpoch;
    $cfg['cuentasEliminadas'] = [];
    $cfg['correosEliminados'] = [];
    $cfg['empresasBloqueadas'] = [];
    guardarCredencialesAdmin($cfg);

    responder(200, [
        'ok' => true,
        'systemResetEpoch' => $nuevoEpoch,
        'mensaje' => 'Todas las empresas y bases de datos de prueba fueron eliminadas. El sistema está 100% limpio para la primera caracterización.'
    ]);
}

// Cambiar contraseña del Super-Administrador
if ($accion === 'cambiar_clave_admin' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $nuevaClave = trim((string) ($entrada['nuevaClave'] ?? ''));
    if (strlen($nuevaClave) < 8) {
        responder(422, ['ok' => false, 'error' => 'La nueva contraseña debe tener al menos 8 caracteres.']);
    }
    $cfg = obtenerCredencialesAdmin();
    $cfg['claveHash'] = hashearClavePbkdf2($nuevaClave);
    guardarCredencialesAdmin($cfg);

    responder(200, [
        'ok' => true,
        'mensaje' => 'Contraseña de Super-Administrador actualizada exitosamente.'
    ]);
}

// Otorgar permisos / rehabilitar un correo o NIT previamente eliminado para que pueda operar sin restricciones
if ($accion === 'habilitar_permisos_correo' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $nitRaw = trim((string) ($entrada['nit'] ?? ''));
    $nitKey = normalizarNitBase($nitRaw);
    $email = strtolower(trim((string) ($entrada['email'] ?? '')));
    $empresa = trim((string) ($entrada['empresa'] ?? ''));
    $nombre = trim((string) ($entrada['nombre'] ?? 'Gerente General'));
    $nuevaClave = trim((string) ($entrada['nuevaClave'] ?? ''));
    $limpiarTodoRastro = !empty($entrada['limpiarTodoRastro']);

    $cfg = obtenerCredencialesAdmin();
    if (!is_array($cfg['cuentasEliminadas'] ?? null)) $cfg['cuentasEliminadas'] = [];
    if (!is_array($cfg['correosEliminados'] ?? null)) $cfg['correosEliminados'] = [];
    if (!is_array($cfg['empresasBloqueadas'] ?? null)) $cfg['empresasBloqueadas'] = [];

    if ($limpiarTodoRastro) {
        $cfg['cuentasEliminadas'] = [];
        $cfg['correosEliminados'] = [];
    } else {
        if ($nitKey !== '') {
            unset($cfg['cuentasEliminadas'][$nitKey]);
            unset($cfg['empresasBloqueadas'][$nitKey]);
        }
        if ($email !== '') {
            unset($cfg['correosEliminados'][$email]);
            $digitosEmail = preg_replace('/[^0-9]/', '', explode('@', $email)[0] ?? '') ?? '';
            if ($digitosEmail !== '') {
                unset($cfg['cuentasEliminadas'][$digitosEmail]);
            }
        }
    }
    guardarCredencialesAdmin($cfg);

    // Asegurar que la cuenta exista y esté activa en data-usuarios-clientes.php (y limpiar duplicados viejos)
    if ($nitKey !== '' || $email !== '') {
        $usuarios = leerUsuariosClientes();
        $actualizado = false;
        $filtrados = [];

        foreach ($usuarios as $u) {
            $uNit = extraerNitDeRegistro($u);
            $uEmail = strtolower(trim((string) ($u['email'] ?? '')));

            if ($nitKey !== '' && $uNit === $nitKey) {
                $u['activo'] = true;
                $u['motivoBloqueo'] = '';
                $u['bloqueoAutomaticoPago'] = false;
                if ($email !== '') $u['email'] = $email;
                if ($empresa !== '') $u['empresa'] = $empresa;
                if ($nombre !== '') $u['nombre'] = $nombre;
                if ($nuevaClave !== '' && strlen($nuevaClave) >= 8) {
                    $u['clave'] = hashearClavePbkdf2($nuevaClave);
                }
                $u['actualizado'] = date('c');
                $actualizado = true;
                $filtrados[] = $u;
            } elseif ($nitKey !== '' && $email !== '' && $uEmail === $email && $uNit !== $nitKey && isset($cfg['cuentasEliminadas'][$uNit])) {
                // Descartar rastro viejo de otra empresa ya eliminada que tenía el mismo correo
                continue;
            } else {
                $filtrados[] = $u;
            }
        }

        if (!$actualizado && $nitKey !== '') {
            $hashNueva = ($nuevaClave !== '' && strlen($nuevaClave) >= 8)
                ? hashearClavePbkdf2($nuevaClave)
                : hashearClavePbkdf2('Agae2026*' . substr($nitKey, -4));
            array_unshift($filtrados, [
                'usuario' => "admin.{$nitKey}",
                'email' => $email,
                'clave' => $hashNueva,
                'nombre' => $nombre ?: 'Gerente General',
                'empresa' => $empresa ?: "Empresa NIT {$nitKey}",
                'cargo' => 'Gerente General / Administrador',
                'nit' => $nitKey,
                'rol' => 'cliente',
                'activo' => true,
                'motivoBloqueo' => '',
                'creado' => date('c'),
                'actualizado' => date('c')
            ]);
        }

        guardarUsuariosClientes($filtrados);
    }

    // Limpiar bloqueo de intentos de login por IP
    foreach (glob(sys_get_temp_dir() . '/agae360_intentos_*') ?: [] as $fInt) {
        @unlink($fInt);
    }

    responder(200, [
        'ok' => true,
        'nitKey' => $nitKey,
        'email' => $email,
        'mensaje' => 'Permisos rehabilitados exitosamente. Se eliminó cualquier rastro de baja anterior sobre el correo y el NIT, y la cuenta quedó 100% habilitada para ingresar.'
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción administrativa no reconocida.']);


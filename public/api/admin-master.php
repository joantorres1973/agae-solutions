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
    // Los tokens de sesión de clientes ("typ": "sesion") y de enlace nunca son tokens de administrador
    if (!is_array($payload) || ($payload['rol'] ?? '') !== 'superadmin' || isset($payload['typ'])) return false;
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

if (!defined('AGAE_AUTH_LIB')) {
    define('AGAE_AUTH_LIB', true);
}
require_once __DIR__ . '/lib-auth-sesion.php'; // superAdminConfigBloquear / superAdminConfigGuardarSeguro

function guardarCredencialesAdmin(array $config): void
{
    if (function_exists('superAdminConfigGuardarSeguro')) {
        superAdminConfigGuardarSeguro($config);
        return;
    }
    $ruta = __DIR__ . '/data-superadmin-config.php';
    $lockPath = __DIR__ . '/data-superadmin-config.lock';
    $fh = @fopen($lockPath, 'c+');
    if ($fh !== false) @flock($fh, LOCK_EX);
    try {
        $config['updatedAt'] = date('c');
        $contenido = "<?php http_response_code(404); exit; ?>\n" .
            json_encode($config, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_INVALID_UTF8_SUBSTITUTE);
        @file_put_contents($ruta, $contenido);
    } finally {
        if ($fh !== false) { @flock($fh, LOCK_UN); @fclose($fh); }
    }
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
    usuariosClientesGuardarSeguro($usuarios);
}

/**
 * Almacenamiento de estados por empresa: delegado a `lib-estado-tenants.php` (el mismo que usa
 * `estado-empresa.php`), para leer siempre la versión más reciente y escribir de forma atómica.
 */
define('AGAE_TENANT_LIB', true);
require_once __DIR__ . '/lib-estado-tenants.php';

/** Compatibilidad: informa el motor de base de datos activo ('mysql' o null → 'file'). */
function obtenerConexionSql(): ?array
{
    $pdo = obtenerConexionMysql();
    return $pdo !== null ? ['pdo' => $pdo, 'driver' => 'mysql'] : null;
}

function obtenerTodosLosEstadosTenants(): array
{
    return listarEstadosTenants();
}

function guardarEstadoTenantDirecto(string $tenantId, array $estado): bool
{
    return guardarEstadoTenant($tenantId, $estado);
}

function eliminarEstadoTenantDirecto(string $tenantId): void
{
    $h = adquirirBloqueoTenant($tenantId);
    eliminarEstadoTenant($tenantId);
    liberarBloqueoTenant($h);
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
    superAdminConfigBloquear(); // leer → modificar → guardar sin choques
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
    // Se llama al listar empresas: soltar el bloqueo ya, no al final del listado
    superAdminConfigLiberar();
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

// Acciones autenticadas del cliente (cuenta principal de la empresa): solicitar usuarios especiales
if ($accion === 'solicitar_usuario_empresa' && $metodo === 'POST') {
    $sesion = sesionVerificarToken();
    if ($sesion === null) {
        responder(401, ['ok' => false, 'error' => 'Sesión expirada o no autenticada.']);
    }
    $nitSesion = normalizarNitBase(tenantClaveDeSesion($sesion));
    if ($nitSesion === '') {
        responder(400, ['ok' => false, 'error' => 'No se pudo identificar el NIT de la empresa en sesión.']);
    }

    $entrada = obtenerEntradaJson();
    $nombre = trim((string) ($entrada['nombre'] ?? ''));
    $email = strtolower(trim((string) ($entrada['email'] ?? '')));
    $cargo = trim((string) ($entrada['cargo'] ?? ''));
    $motivo = trim((string) ($entrada['motivo'] ?? ''));
    $permisos = is_array($entrada['permisosSolicitados'] ?? null) ? $entrada['permisosSolicitados'] : [];

    if ($nombre === '' || $email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        responder(422, ['ok' => false, 'error' => 'Nombre completo y correo electrónico válido son obligatorios.']);
    }

    superAdminConfigBloquear();
    $cfg = obtenerCredencialesAdmin();
    if (!is_array($cfg['solicitudesUsuarios'] ?? null)) {
        $cfg['solicitudesUsuarios'] = [];
    }

    $nuevaSolicitud = [
        'id' => 'SOL-' . strtoupper(bin2hex(random_bytes(4))),
        'nit' => $nitSesion,
        'empresa' => (string) ($sesion['empresa'] ?? "Empresa NIT {$nitSesion}"),
        'solicitadoPor' => (string) ($sesion['sub'] ?? ''),
        'nombre' => $nombre,
        'email' => $email,
        'cargo' => $cargo ?: 'Usuario Operativo',
        'motivo' => $motivo,
        'permisosSolicitados' => [
            'mode' => 'CUSTOM',
            'systems' => is_array($permisos['systems'] ?? null) ? array_values($permisos['systems']) : ['SST'],
            'sidebar' => is_array($permisos['sidebar'] ?? null) ? array_values($permisos['sidebar']) : [],
            'sstTools' => is_array($permisos['sstTools'] ?? null) ? array_values($permisos['sstTools']) : null
        ],
        'estado' => 'PENDIENTE',
        'creado' => date('c')
    ];

    array_unshift($cfg['solicitudesUsuarios'], $nuevaSolicitud);
    guardarCredencialesAdmin($cfg);

    // Notificar por correo al Super-Administrador AGAE
    $correoAdminEnviado = false;
    try {
        if (!defined('AGAE_CORREO_LIB')) {
            define('AGAE_CORREO_LIB', true);
        }
        $libCorreo = __DIR__ . '/lib-correo.php';
        if (is_file($libCorreo)) {
            require_once $libCorreo;
            $smtpCfg = function_exists('correoConfigSmtp') ? correoConfigSmtp() : null;
            $de = ($smtpCfg && !empty($smtpCfg['usuario'])) ? (string) $smtpCfg['usuario'] : 'no-reply@agaesolutions.com';
            $empresaEsc = htmlspecialchars((string) $nuevaSolicitud['empresa'], ENT_QUOTES, 'UTF-8');
            $nitEsc = htmlspecialchars($nitSesion, ENT_QUOTES, 'UTF-8');
            $nombreEsc = htmlspecialchars($nombre, ENT_QUOTES, 'UTF-8');
            $emailEsc = htmlspecialchars($email, ENT_QUOTES, 'UTF-8');
            $cargoEsc = htmlspecialchars($nuevaSolicitud['cargo'], ENT_QUOTES, 'UTF-8');
            $motivoEsc = htmlspecialchars($motivo !== '' ? $motivo : 'Sin observaciones adicionales', ENT_QUOTES, 'UTF-8');
            $sidebarList = implode(', ', $nuevaSolicitud['permisosSolicitados']['sidebar'] ?: ['Según selección del admin']);
            $sstCount = is_array($nuevaSolicitud['permisosSolicitados']['sstTools']) ? count($nuevaSolicitud['permisosSolicitados']['sstTools']) : 0;
            $asunto = "[AGAE Admin] Nueva solicitud de Usuario Especial — {$nuevaSolicitud['empresa']} ({$nombre})";
            $html = "
                <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px;'>
                    <h2 style='color:#0f172a;margin-top:0;'>Nueva Solicitud de Usuario Especial</h2>
                    <p style='color:#334155;'>La empresa <strong>{$empresaEsc}</strong> (NIT: <strong>{$nitEsc}</strong>) ha solicitado la creación y habilitación de un usuario con permisos específicos:</p>
                    <table style='width:100%;border-collapse:collapse;margin:14px 0;font-size:13px;'>
                        <tr><td style='padding:6px 0;color:#64748b;'>Nombre:</td><td style='padding:6px 0;font-weight:bold;color:#0f172a;'>{$nombreEsc}</td></tr>
                        <tr><td style='padding:6px 0;color:#64748b;'>Correo:</td><td style='padding:6px 0;font-weight:bold;color:#0f172a;'>{$emailEsc}</td></tr>
                        <tr><td style='padding:6px 0;color:#64748b;'>Cargo / Rol:</td><td style='padding:6px 0;color:#0f172a;'>{$cargoEsc}</td></tr>
                        <tr><td style='padding:6px 0;color:#64748b;'>Módulos solicitados:</td><td style='padding:6px 0;color:#0f172a;'>" . htmlspecialchars($sidebarList, ENT_QUOTES, 'UTF-8') . " (Submódulos SG-SST: {$sstCount})</td></tr>
                        <tr><td style='padding:6px 0;color:#64748b;'>Observación:</td><td style='padding:6px 0;color:#0f172a;'>{$motivoEsc}</td></tr>
                    </table>
                    <p style='margin-top:18px;'>
                        <a href='https://agaesolutions.com/admin/' style='display:inline-block;padding:10px 18px;background:#0f766e;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;'>Ir a Consola Admin para Habilitar Módulos y Credenciales</a>
                    </p>
                </div>
            ";
            $textoPlano = "Nueva solicitud de Usuario Especial\nEmpresa: {$nuevaSolicitud['empresa']} (NIT {$nitSesion})\nNombre: {$nombre}\nCorreo: {$email}\nCargo: {$nuevaSolicitud['cargo']}\nMódulos: {$sidebarList} (SG-SST: {$sstCount})\nIngresa a https://agaesolutions.com/admin/ para habilitarle los módulos y generar credenciales.";

            $destinatariosAdmin = [];
            if (is_array($cfg['usuariosPermitidos'] ?? null)) {
                foreach ($cfg['usuariosPermitidos'] as $uPerm) {
                    $uPermStr = strtolower(trim((string) $uPerm));
                    if ($uPermStr !== '' && filter_var($uPermStr, FILTER_VALIDATE_EMAIL)) {
                        $destinatariosAdmin[] = $uPermStr;
                    }
                }
            }
            if (empty($destinatariosAdmin)) {
                $destinatariosAdmin = ['ing.alejatorres@gmail.com', 'gerencia@agaesolutions.com'];
            }
            foreach (array_unique($destinatariosAdmin) as $dest) {
                if (function_exists('enviarCorreoRobusto')) {
                    if (enviarCorreoRobusto($smtpCfg, $de, 'AGAE Solutions Notificaciones', $dest, $asunto, $html, $textoPlano)) {
                        $correoAdminEnviado = true;
                    }
                }
            }
        }
    } catch (Throwable $e) {
        error_log('solicitar_usuario_empresa notify error: ' . $e->getMessage());
    }

    responder(200, [
        'ok' => true,
        'solicitud' => $nuevaSolicitud,
        'notificadoAdmin' => $correoAdminEnviado,
        'mensaje' => 'Solicitud de usuario enviada al Super-Administrador AGAE. Recibirá la notificación para habilitar los módulos y credenciales.'
    ]);
}

if ($accion === 'listar_mis_solicitudes_usuarios' && $metodo === 'GET') {
    $sesion = sesionVerificarToken();
    if ($sesion === null) {
        responder(401, ['ok' => false, 'error' => 'Sesión expirada o no autenticada.']);
    }
    $nitSesion = normalizarNitBase(tenantClaveDeSesion($sesion));
    $cfg = obtenerCredencialesAdmin();
    $todas = is_array($cfg['solicitudesUsuarios'] ?? null) ? $cfg['solicitudesUsuarios'] : [];
    $mias = array_values(array_filter($todas, function ($s) use ($nitSesion) {
        return normalizarNitBase((string) ($s['nit'] ?? '')) === $nitSesion;
    }));

    $usuarios = leerUsuariosClientes();
    $usuariosEmpresa = [];
    foreach ($usuarios as $u) {
        if (extraerNitDeRegistro($u) === $nitSesion) {
            $usuariosEmpresa[] = [
                'usuario' => (string) ($u['usuario'] ?? ''),
                'email' => (string) ($u['email'] ?? ''),
                'nombre' => (string) ($u['nombre'] ?? ''),
                'cargo' => (string) ($u['cargo'] ?? ''),
                'activo' => (bool) ($u['activo'] ?? true),
                'motivoBloqueo' => (string) ($u['motivoBloqueo'] ?? ''),
                'modulosPermitidos' => $u['modulosPermitidos'] ?? null,
                'creado' => (string) ($u['creado'] ?? '')
            ];
        }
    }

    responder(200, [
        'ok' => true,
        'solicitudes' => $mias,
        'usuariosEmpresa' => $usuariosEmpresa
    ]);
}

// Todas las demás acciones requieren token válido de Super-Administrador
if (!verificarTokenAdmin()) {
    responder(401, [
        'ok' => false,
        'error' => 'Sesión de Super-Administrador expirada o no autorizada.'
    ]);
}

// Las acciones del Super-Admin leen y modifican cuentas/configuración: una a la vez (ver lib-auth-sesion.php)
superAdminConfigBloquear();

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
                    : (is_array($estado['allowedSidebarModules'] ?? null) ? $estado['allowedSidebarModules'] : null),
                'allowedSstTools' => is_array($org['allowedSstTools'] ?? null)
                    ? $org['allowedSstTools']
                    : (is_array($estado['allowedSstTools'] ?? null) ? $estado['allowedSstTools'] : null)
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
                    : (is_array($estado['allowedSidebarModules'] ?? null) ? $estado['allowedSidebarModules'] : null),
                'allowedSstTools' => is_array($org['allowedSstTools'] ?? null)
                    ? $org['allowedSstTools']
                    : (is_array($estado['allowedSstTools'] ?? null) ? $estado['allowedSstTools'] : null)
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

    superAdminConfigBloquear(); // leer → modificar → guardar sin choques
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
    superAdminConfigBloquear(); // leer → modificar → guardar sin choques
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

    $bloqueoTenant = adquirirBloqueoTenant($nitKey);
    if ($bloqueoTenant === null) {
        responder(503, ['ok' => false, 'error' => 'La empresa está guardando cambios en este momento. Reintente en unos segundos.']);
    }
    $actual = leerEstadoTenant($nitKey) ?? [];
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
    liberarBloqueoTenant($bloqueoTenant);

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
    $allowedSstTools = array_key_exists('allowedSstTools', $entrada)
        ? (is_array($entrada['allowedSstTools']) ? array_values($entrada['allowedSstTools']) : null)
        : null;

    $bloqueoTenant = adquirirBloqueoTenant($nitKey);
    if ($bloqueoTenant === null) {
        responder(503, ['ok' => false, 'error' => 'La empresa está guardando cambios en este momento. Reintente en unos segundos.']);
    }
    $estado = leerEstadoTenant($nitKey) ?? [];
    $estado['activeModules'] = $activeModules;
    $estado['allowedSidebarModules'] = $allowedSidebar;
    $estado['allowedSstTools'] = $allowedSstTools;
    if (!is_array($estado['organization'] ?? null)) {
        $estado['organization'] = ['nit' => $nitKey];
    }
    $estado['organization']['activeModules'] = $activeModules;
    $estado['organization']['allowedSidebarModules'] = $allowedSidebar;
    $estado['organization']['allowedSstTools'] = $allowedSstTools;
    if (is_array($estado['characterization'] ?? null)) {
        $estado['characterization']['activeModules'] = $activeModules;
    }
    $estado['updatedAtServer'] = date('c');
    guardarEstadoTenantDirecto($nitKey, $estado);
    liberarBloqueoTenant($bloqueoTenant);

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
        'allowedSstTools' => $allowedSstTools,
        'mensaje' => 'Módulos y permisos actualizados correctamente.'
    ]);
}

// Listar solicitudes de usuarios con permisos especiales (Super-Admin)
if ($accion === 'listar_solicitudes_usuarios' && $metodo === 'GET') {
    $cfg = obtenerCredencialesAdmin();
    $solicitudes = is_array($cfg['solicitudesUsuarios'] ?? null) ? $cfg['solicitudesUsuarios'] : [];
    responder(200, [
        'ok' => true,
        'solicitudes' => $solicitudes
    ]);
}

function enviarCorreoCredencialesCorporativo(
    string $email,
    string $nombre,
    string $usuario,
    string $clavePlano,
    string $empresa,
    string $cargo,
    string $nitKey,
    string $mensajePersonalizado = '',
    string $imagenUrl = ''
): bool {
    try {
        if (!defined('AGAE_CORREO_LIB')) {
            define('AGAE_CORREO_LIB', true);
        }
        $libCorreo = __DIR__ . '/lib-correo.php';
        if (!is_file($libCorreo)) {
            return false;
        }
        require_once $libCorreo;
        if (!function_exists('enviarCorreoRobusto')) {
            return false;
        }
        $smtpCfg = function_exists('correoConfigSmtp') ? correoConfigSmtp() : null;
        $de = ($smtpCfg && !empty($smtpCfg['usuario'])) ? (string) $smtpCfg['usuario'] : 'ventas@agaesolutions.com';
        $deNombre = 'AGAE SOLUTIONS • Plataforma Integral 360+';

        $empresaEsc = htmlspecialchars($empresa, ENT_QUOTES, 'UTF-8');
        $nitEsc = htmlspecialchars($nitKey, ENT_QUOTES, 'UTF-8');
        $nombreEsc = htmlspecialchars($nombre, ENT_QUOTES, 'UTF-8');
        $emailEsc = htmlspecialchars($email, ENT_QUOTES, 'UTF-8');
        $usuarioEsc = htmlspecialchars($usuario, ENT_QUOTES, 'UTF-8');
        $claveEsc = htmlspecialchars($clavePlano, ENT_QUOTES, 'UTF-8');
        $cargoEsc = htmlspecialchars($cargo, ENT_QUOTES, 'UTF-8');

        $asunto = "Credenciales de Acceso a AGAE Integral 360+ — {$empresa}";
        $bloqueMensaje = '';
        if (trim($mensajePersonalizado) !== '') {
            $msgEsc = nl2br(htmlspecialchars(trim($mensajePersonalizado), ENT_QUOTES, 'UTF-8'));
            $bloqueMensaje = "
                <div style='background:#ecfdf5;border-left:4px solid #059669;border-radius:8px;padding:14px 16px;margin:16px 0;color:#064e3b;font-size:14px;line-height:1.55;'>
                    {$msgEsc}
                </div>
            ";
        }
        $bloqueImagen = '';
        $adjuntosCorreo = [];
        $imgNorm = trim($imagenUrl);
        if ($imgNorm !== '') {
            if (preg_match('#^data:image/(png|jpe?g|webp|gif);base64,(.+)$#i', $imgNorm, $mImg)) {
                $extImg = strtolower($mImg[1]) === 'jpeg' ? 'jpg' : strtolower($mImg[1]);
                $mimeImg = 'image/' . ($extImg === 'jpg' ? 'jpeg' : $extImg);
                $adjuntosCorreo[] = [
                    'nombre' => 'agae_promo.' . $extImg,
                    'tipo' => $mimeImg,
                    'contenidoBase64' => $mImg[2],
                    'cid' => 'agae_promo_img'
                ];
                $bloqueImagen = "
                    <div style='margin:16px 0;text-align:center;'>
                        <img src='cid:agae_promo_img' alt='AGAE Solutions' style='max-width:100%;height:auto;border-radius:10px;display:block;margin:0 auto;border:1px solid #e2e8f0;' />
                    </div>
                ";
            } else {
                $rutaLocalImg = '';
                if (preg_match('#/(?:api/)?uploads/correo/([a-zA-Z0-9._-]+)$#', $imgNorm, $mPath)) {
                    $cand1 = dirname(__DIR__) . '/uploads/correo/' . $mPath[1];
                    $cand2 = __DIR__ . '/uploads/correo/' . $mPath[1];
                    if (is_file($cand1)) $rutaLocalImg = $cand1;
                    elseif (is_file($cand2)) $rutaLocalImg = $cand2;
                }
                if ($rutaLocalImg !== '') {
                    $binImg = @file_get_contents($rutaLocalImg);
                    $extImg = strtolower(pathinfo($rutaLocalImg, PATHINFO_EXTENSION) ?: 'jpg');
                    $mimeImg = 'image/' . ($extImg === 'jpg' ? 'jpeg' : $extImg);
                    if ($binImg !== false && $binImg !== '') {
                        $adjuntosCorreo[] = [
                            'nombre' => basename($rutaLocalImg),
                            'tipo' => $mimeImg,
                            'contenidoBase64' => base64_encode($binImg),
                            'cid' => 'agae_promo_img'
                        ];
                        $bloqueImagen = "
                            <div style='margin:16px 0;text-align:center;'>
                                <img src='cid:agae_promo_img' alt='AGAE Solutions' style='max-width:100%;height:auto;border-radius:10px;display:block;margin:0 auto;border:1px solid #e2e8f0;' />
                            </div>
                        ";
                    }
                }
                if ($bloqueImagen === '') {
                    if (strpos($imgNorm, '/') === 0) {
                        $imgNorm = 'https://agaesolutions.com' . $imgNorm;
                    }
                    if (preg_match('#^https?://#i', $imgNorm)) {
                        $imgEsc = htmlspecialchars($imgNorm, ENT_QUOTES, 'UTF-8');
                        $bloqueImagen = "
                            <div style='margin:16px 0;text-align:center;'>
                                <img src='{$imgEsc}' alt='AGAE Solutions' style='max-width:100%;height:auto;border-radius:10px;display:block;margin:0 auto;border:1px solid #e2e8f0;' />
                            </div>
                        ";
                    }
                }
            }
        }
        $html = "
            <div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:14px;background:#ffffff;'>
                <div style='background:#0f172a;color:#ffffff;padding:18px 22px;border-radius:10px;margin-bottom:20px;'>
                    <h2 style='margin:0;font-size:18px;'>Bienvenido a AGAE Integral 360+</h2>
                    <p style='margin:4px 0 0;font-size:12px;color:#94a3b8;'>AGAE SOLUTIONS S.A.S. • Gestión HSEQ</p>
                </div>
                <p style='color:#334155;font-size:14px;line-height:1.5;'>Hola <strong>{$nombreEsc}</strong>,</p>
                <p style='color:#334155;font-size:14px;line-height:1.5;'>
                    El administrador de AGAE Solutions ha creado y habilitado tu cuenta de acceso para la empresa <strong>{$empresaEsc}</strong> (NIT: <strong>{$nitEsc}</strong>).
                </p>
                {$bloqueMensaje}
                {$bloqueImagen}
                <div style='background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:16px;margin:18px 0;'>
                    <table style='width:100%;border-collapse:collapse;font-size:13px;'>
                        <tr><td style='padding:6px 0;color:#64748b;width:150px;'>Portal Web:</td><td style='padding:6px 0;font-weight:bold;color:#0f172a;'>https://agaesolutions.com</td></tr>
                        <tr><td style='padding:6px 0;color:#64748b;'>Usuario:</td><td style='padding:6px 0;font-weight:bold;color:#0f766e;'>{$usuarioEsc}</td></tr>
                        <tr><td style='padding:6px 0;color:#64748b;'>Correo de ingreso:</td><td style='padding:6px 0;font-weight:bold;color:#0f172a;'>{$emailEsc}</td></tr>
                        <tr><td style='padding:6px 0;color:#64748b;'>Contraseña temporal:</td><td style='padding:6px 0;font-weight:bold;font-family:monospace;font-size:15px;color:#0f172a;'>{$claveEsc}</td></tr>
                        <tr><td style='padding:6px 0;color:#64748b;'>Cargo / Rol:</td><td style='padding:6px 0;color:#0f172a;'>{$cargoEsc}</td></tr>
                    </table>
                </div>
                <p style='margin:20px 0;'>
                    <a href='https://agaesolutions.com' style='display:inline-block;padding:12px 22px;background:#059669;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;font-size:14px;'>Ingresar a la Plataforma</a>
                </p>
                <p style='color:#64748b;font-size:12px;line-height:1.5;'>
                    Por seguridad, te recomendamos cambiar tu contraseña desde el módulo de configuración o mediante \"¿Olvidaste tu contraseña?\" al ingresar.
                </p>
            </div>
        ";
        $textoPlano = "Bienvenido a AGAE Integral 360+\n\n"
            . "Hola {$nombre},\n"
            . "Se ha creado tu cuenta para {$empresa} (NIT: {$nitKey}).\n\n"
            . (trim($mensajePersonalizado) !== '' ? trim($mensajePersonalizado) . "\n\n" : '')
            . "DATOS DE ACCESO:\n"
            . "- Portal: https://agaesolutions.com\n"
            . "- Usuario: {$usuario} (también puedes ingresar con {$email})\n"
            . "- Contraseña temporal: {$clavePlano}\n"
            . "- Cargo: {$cargo}\n\n"
            . "AGAE SOLUTIONS S.A.S.";

        return enviarCorreoRobusto($smtpCfg, $de, $deNombre, $email, $asunto, $html, $textoPlano, $de, null, $adjuntosCorreo);
    } catch (Throwable $e) {
        error_log('enviarCorreoCredencialesCorporativo error: ' . $e->getMessage());
        return false;
    }
}

// Subir imagen promocional / demo para correos corporativos (Super-Admin)
if ($accion === 'subir_imagen_correo' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $dataUrl = (string) ($entrada['dataUrl'] ?? '');
    if (!preg_match('#^data:image/(png|jpe?g|webp|gif);base64,(.+)$#i', $dataUrl, $m)) {
        responder(422, ['ok' => false, 'error' => 'Formato de imagen no válido. Usa PNG, JPG, WebP o GIF.']);
    }
    $ext = strtolower($m[1]) === 'jpeg' ? 'jpg' : strtolower($m[1]);
    $bin = base64_decode($m[2], true);
    if ($bin === false || strlen($bin) === 0 || strlen($bin) > 3 * 1024 * 1024) {
        responder(422, ['ok' => false, 'error' => 'La imagen supera el límite de 3 MB o está dañada.']);
    }
    $dirCorreo = dirname(__DIR__) . '/uploads/correo';
    if (!is_dir($dirCorreo)) {
        @mkdir($dirCorreo, 0755, true);
    }
    $htaccessCorreo = $dirCorreo . '/.htaccess';
    if (!is_file($htaccessCorreo)) {
        @file_put_contents(
            $htaccessCorreo,
            "Options -Indexes\n<FilesMatch \"\\.(php|phtml|php3|php4|php5|php7|phps|phar|pl|py|cgi|sh|htaccess)$\">\n  Require all denied\n</FilesMatch>\n<IfModule mod_headers.c>\n  Header set Cache-Control \"public, max-age=604800\"\n</IfModule>\n"
        );
    }
    $nombreArchivo = 'promo_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    if (@file_put_contents($dirCorreo . '/' . $nombreArchivo, $bin) === false) {
        responder(500, ['ok' => false, 'error' => 'No se pudo guardar la imagen en el servidor.']);
    }
    $urlPublica = 'https://agaesolutions.com/uploads/correo/' . $nombreArchivo;
    responder(200, ['ok' => true, 'url' => $urlPublica]);
}

// Crear nueva cuenta de empresa desde el panel Super-Admin y enviar credenciales por correo corporativo
if ($accion === 'crear_cuenta_empresa' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $empresaNombre = trim((string) ($entrada['empresa'] ?? ''));
    $nitKey = normalizarNitBase((string) ($entrada['nit'] ?? ''));
    $nombre = trim((string) ($entrada['nombre'] ?? ''));
    $email = strtolower(trim((string) ($entrada['email'] ?? '')));
    $cargo = trim((string) ($entrada['cargo'] ?? 'Responsable del SG-SST'));
    $telefono = trim((string) ($entrada['telefono'] ?? ''));
    $ciudad = trim((string) ($entrada['ciudad'] ?? ''));
    $ciiu = trim((string) ($entrada['ciiu'] ?? ''));
    $actividadEconomica = trim((string) ($entrada['actividadEconomica'] ?? ''));
    $mensajePersonalizado = trim((string) ($entrada['mensajePersonalizado'] ?? ''));
    $imagenUrl = trim((string) ($entrada['imagenUrl'] ?? ''));
    $workers = max(1, (int) ($entrada['workers'] ?? 10));
    $riskLevel = max(1, min(5, (int) ($entrada['riskLevel'] ?? 1)));
    $activeModules = is_array($entrada['activeModules'] ?? null) && count($entrada['activeModules']) > 0
        ? array_values($entrada['activeModules'])
        : ['SST', 'TRANSVERSAL'];
    $enviarCorreo = !isset($entrada['enviarCorreo']) || (bool) $entrada['enviarCorreo'];

    if ($empresaNombre === '' || $nitKey === '' || $nombre === '' || $email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        responder(422, ['ok' => false, 'error' => 'Razón social, NIT válido, nombre del responsable y correo electrónico válido son obligatorios.']);
    }

    $usuarios = leerUsuariosClientes();
    foreach ($usuarios as $uExist) {
        $uMail = strtolower(trim((string) ($uExist['email'] ?? '')));
        $uNit = normalizarNitBase((string) ($uExist['nit'] ?? ''));
        if ($uMail === $email) {
            responder(409, ['ok' => false, 'error' => "Ya existe una cuenta registrada con el correo {$email}."]);
        }
        if ($uNit === $nitKey) {
            responder(409, ['ok' => false, 'error' => "La empresa con NIT {$nitKey} ya tiene una cuenta registrada."]);
        }
    }

    $claveManual = trim((string) ($entrada['clave'] ?? ''));
    $clavePlano = $claveManual !== '' ? $claveManual : ('Agae' . substr(bin2hex(random_bytes(3)), 0, 5) . '!');
    $usuarioRaw = 'admin.' . $nitKey;

    $nuevoRegistro = [
        'usuario' => $usuarioRaw,
        'email' => $email,
        'clave' => hashearClavePbkdf2($clavePlano),
        'nombre' => $nombre,
        'empresa' => $empresaNombre,
        'cargo' => $cargo,
        'telefono' => $telefono,
        'ciudad' => $ciudad,
        'nit' => $nitKey,
        'rol' => 'cliente',
        'activo' => true,
        'motivoBloqueo' => '',
        'modulosPermitidos' => null,
        'creado' => date('c'),
        'actualizado' => date('c')
    ];

    $usuarios[] = $nuevoRegistro;
    guardarUsuariosClientes($usuarios);

    $standardsCount = ($riskLevel >= 4 || $workers > 50) ? 60 : ($workers > 10 ? 21 : 7);
    $estadoExistente = leerEstadoTenant($nitKey);
    if (!is_array($estadoExistente)) {
        $estadoInicial = [
            'organization' => [
                'name' => $empresaNombre,
                'nit' => $nitKey,
                'ciiu' => $ciiu,
                'economicActivity' => $actividadEconomica,
                'riskLevelArl' => $riskLevel,
                'employeeCount' => $workers,
                'contractorCount' => 0,
                'phone' => $telefono,
                'city' => $ciudad,
                'email' => $email
            ],
            'activeModules' => $activeModules,
            'characterization' => [
                'calculatedSstStandards' => $standardsCount,
                'identification' => [
                    'razonSocial' => $empresaNombre,
                    'nit' => $nitKey,
                    'ciiu' => $ciiu,
                    'actividadEconomica' => $actividadEconomica,
                    'emailContacto' => $email,
                    'nombreResponsableSst' => $nombre
                ],
                'size' => [
                    'totalTrabajadores' => $workers
                ],
                'sst' => [
                    'claseRiesgoArl' => $riskLevel
                ]
            ]
        ];
        guardarEstadoTenantDirecto($nitKey, $estadoInicial);
    }

    $correoEnviado = false;
    if ($enviarCorreo) {
        $correoEnviado = enviarCorreoCredencialesCorporativo(
            $email,
            $nombre,
            $usuarioRaw,
            $clavePlano,
            $empresaNombre,
            $cargo,
            $nitKey,
            $mensajePersonalizado,
            $imagenUrl
        );
    }

    responder(200, [
        'ok' => true,
        'usuario' => $usuarioRaw,
        'email' => $email,
        'empresa' => $empresaNombre,
        'nit' => $nitKey,
        'claveTemporal' => $clavePlano,
        'correoEnviado' => $correoEnviado,
        'mensaje' => $correoEnviado
            ? "Cuenta {$usuarioRaw} creada y credenciales enviadas al correo {$email}."
            : "Cuenta {$usuarioRaw} creada. Contraseña temporal: {$clavePlano} (no se pudo enviar el correo automáticamente)."
    ]);
}

// Crear usuario adicional con permisos especiales para una empresa (Super-Admin)
if ($accion === 'crear_usuario_empresa' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $nitKey = normalizarNitBase((string) ($entrada['nit'] ?? ''));
    if ($nitKey === '') {
        responder(400, ['ok' => false, 'error' => 'NIT de empresa requerido.']);
    }

    $nombre = trim((string) ($entrada['nombre'] ?? ''));
    $email = strtolower(trim((string) ($entrada['email'] ?? '')));
    $cargo = trim((string) ($entrada['cargo'] ?? 'Usuario Operativo'));
    $empresaNombre = trim((string) ($entrada['empresa'] ?? "Empresa NIT {$nitKey}"));
    $solicitudId = trim((string) ($entrada['solicitudId'] ?? ''));
    $claveManual = trim((string) ($entrada['clave'] ?? ''));
    $clavePlano = $claveManual !== '' ? $claveManual : ('Agae' . substr(bin2hex(random_bytes(3)), 0, 5) . '!');

    if ($nombre === '' || $email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        responder(422, ['ok' => false, 'error' => 'Nombre completo y correo electrónico válido son obligatorios.']);
    }

    $usuarioRaw = strtolower(trim((string) ($entrada['usuario'] ?? '')));
    if ($usuarioRaw === '') {
        $baseSlug = strtolower(preg_replace('/[^a-z0-9]/', '', iconv('UTF-8', 'ASCII//TRANSLIT', explode(' ', $nombre)[0]) ?: 'usuario') ?? 'usuario');
        if ($baseSlug === '') $baseSlug = 'usuario';
        $usuarioRaw = $baseSlug . '.' . $nitKey;
    }

    $usuarios = leerUsuariosClientes();
    foreach ($usuarios as $uExist) {
        $uName = strtolower(trim((string) ($uExist['usuario'] ?? '')));
        $uMail = strtolower(trim((string) ($uExist['email'] ?? '')));
        if ($uMail === $email) {
            responder(409, ['ok' => false, 'error' => "Ya existe un usuario registrado con el correo {$email}."]);
        }
        if ($uName === $usuarioRaw) {
            $usuarioRaw .= '.' . substr(bin2hex(random_bytes(2)), 0, 3);
        }
    }

    $cfg = obtenerCredencialesAdmin();
    $bloqueadasCfg = is_array($cfg['empresasBloqueadas'] ?? null) ? $cfg['empresasBloqueadas'] : [];
    $empresaBloqueada = isset($bloqueadasCfg[$nitKey]);
    $motivoBloqueo = $empresaBloqueada ? (string) $bloqueadasCfg[$nitKey] : '';

    $perm = is_array($entrada['modulosPermitidos'] ?? null) ? $entrada['modulosPermitidos'] : null;
    $nuevoRegistro = [
        'usuario' => $usuarioRaw,
        'email' => $email,
        'clave' => hashearClavePbkdf2($clavePlano),
        'nombre' => $nombre,
        'empresa' => $empresaNombre,
        'cargo' => $cargo,
        'nit' => $nitKey,
        'rol' => 'cliente',
        'activo' => !$empresaBloqueada,
        'motivoBloqueo' => $motivoBloqueo,
        'modulosPermitidos' => $perm,
        'creado' => date('c'),
        'actualizado' => date('c')
    ];

    $usuarios[] = $nuevoRegistro;
    guardarUsuariosClientes($usuarios);

    if ($solicitudId !== '' && is_array($cfg['solicitudesUsuarios'] ?? null)) {
        foreach ($cfg['solicitudesUsuarios'] as &$sol) {
            if (($sol['id'] ?? '') === $solicitudId) {
                $sol['estado'] = 'APROBADA';
                $sol['usuarioCreado'] = $usuarioRaw;
                $sol['atendidoAt'] = date('c');
            }
        }
        unset($sol);
        guardarCredencialesAdmin($cfg);
    }

    $enviarCorreo = !isset($entrada['enviarCorreo']) || (bool) $entrada['enviarCorreo'];
    $correoEnviado = false;
    if ($enviarCorreo && !$empresaBloqueada) {
        $correoEnviado = enviarCorreoCredencialesCorporativo(
            $email,
            $nombre,
            $usuarioRaw,
            $clavePlano,
            $empresaNombre,
            $cargo,
            $nitKey
        );
    }

    responder(200, [
        'ok' => true,
        'usuario' => $usuarioRaw,
        'email' => $email,
        'claveTemporal' => $clavePlano,
        'activo' => !$empresaBloqueada,
        'correoEnviado' => $correoEnviado,
        'mensaje' => $empresaBloqueada
            ? "Usuario {$usuarioRaw} creado, pero permanece bloqueado porque la empresa tiene mora/bloqueo activo."
            : ($correoEnviado
                ? "Usuario {$usuarioRaw} creado y credenciales enviadas al correo {$email}."
                : "Usuario {$usuarioRaw} creado y habilitado exitosamente.")
    ]);
}

if ($accion === 'rechazar_solicitud_usuario' && $metodo === 'POST') {
    $entrada = obtenerEntradaJson();
    $solicitudId = trim((string) ($entrada['solicitudId'] ?? ''));
    $motivoRechazo = trim((string) ($entrada['motivo'] ?? 'Solicitud rechazada por el administrador.'));
    if ($solicitudId === '') {
        responder(400, ['ok' => false, 'error' => 'ID de solicitud requerido.']);
    }
    $cfg = obtenerCredencialesAdmin();
    if (is_array($cfg['solicitudesUsuarios'] ?? null)) {
        foreach ($cfg['solicitudesUsuarios'] as &$sol) {
            if (($sol['id'] ?? '') === $solicitudId) {
                $sol['estado'] = 'RECHAZADA';
                $sol['motivoRechazo'] = $motivoRechazo;
                $sol['atendidoAt'] = date('c');
            }
        }
        unset($sol);
        guardarCredencialesAdmin($cfg);
    }
    responder(200, ['ok' => true, 'mensaje' => 'Solicitud marcada como rechazada.']);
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
    $bloqueoTenant = adquirirBloqueoTenant($nitKey);
    if ($bloqueoTenant === null) {
        responder(503, ['ok' => false, 'error' => 'La empresa está guardando cambios en este momento. Reintente en unos segundos.']);
    }
    $estado = leerEstadoTenant($nitKey) ?? [];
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
    liberarBloqueoTenant($bloqueoTenant);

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

    // 3. Eliminar todos los archivos de tenants y sus respaldos rotativos
    $dirTenants = __DIR__ . '/tenants';
    if (is_dir($dirTenants)) {
        foreach (glob($dirTenants . '/tenant_*.php*') ?: [] as $f) {
            @unlink($f);
        }
        $dirRespaldos = $dirTenants . '/respaldos';
        if (is_dir($dirRespaldos)) {
            foreach (glob($dirRespaldos . '/tenant_*.php*') ?: [] as $f) {
                @unlink($f);
            }
        }
    }

    // 4. Limpiar archivos de reportes QR, inspecciones, encuestas, sugerencias y procesos electorales
    $archivosAuxiliares = [
        __DIR__ . '/data-reportes-qr.php',
        __DIR__ . '/data-inspecciones-remotas.php',
        __DIR__ . '/data-encuestas-eficacia.php',
        __DIR__ . '/data-inspecciones.php',
        __DIR__ . '/data-inspecciones.php.lock',
        __DIR__ . '/data-reportes.php',
        __DIR__ . '/data-reportes.php.lock',
        __DIR__ . '/data-encuestas.php',
        __DIR__ . '/data-encuestas.php.lock',
        __DIR__ . '/data-sugerencias.php',
        __DIR__ . '/data-sugerencias.php.lock',
        __DIR__ . '/data-correos-log.php',
        __DIR__ . '/data-correos-log.php.lock',
        __DIR__ . '/data-sociodemografico.php',
        __DIR__ . '/data-sociodemografico.php.lock',
        __DIR__ . '/data-archivos.php',
        __DIR__ . '/data-archivos.php.lock'
    ];
    foreach ($archivosAuxiliares as $aux) {
        if (is_file($aux)) {
            @unlink($aux);
        }
    }
    $dirData = __DIR__ . '/data';
    if (is_dir($dirData)) {
        foreach (glob($dirData . '/*') ?: [] as $df) {
            if (is_file($df) && basename($df) !== '.htaccess') {
                @unlink($df);
            }
        }
    }

    // 5. Actualizar systemResetEpoch para que todos los navegadores purguen su localStorage automáticamente
    superAdminConfigBloquear(); // leer → modificar → guardar sin choques
    $cfg = obtenerCredencialesAdmin();
    $nuevoEpoch = 'agae-clean-' . date('Ymd-His') . '-' . substr(bin2hex(random_bytes(3)), 0, 6);
    $cfg['systemResetEpoch'] = $nuevoEpoch;
    $cfg['cuentasEliminadas'] = [];
    $cfg['correosEliminados'] = [];
    $cfg['empresasBloqueadas'] = [];
    $cfg['solicitudesUsuarios'] = [];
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
    superAdminConfigBloquear(); // leer → modificar → guardar sin choques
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

    superAdminConfigBloquear(); // leer → modificar → guardar sin choques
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


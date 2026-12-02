<?php
/**
 * Inicio de sesión, registro y establecimiento seguro de contraseña por enlace (AGAE Integral 360+).
 *   POST ?accion=ingresar                {usuario, clave}
 *   POST ?accion=registrar_cliente       {usuario, email, clave, nombre, empresa, cargo, nit, rol}
 *   POST ?accion=verificar_token_clave   {token}
 *   POST ?accion=establecer_clave_enlace {token, clave}
 *   GET  ?accion=sesion
 *   POST ?accion=salir
 */
declare(strict_types=1);

const MAX_INTENTOS = 25;       // intentos fallidos por IP...
const VENTANA_INTENTOS = 600;  // ...en 10 minutos
const DURACION_SESION = 28800; // 8 horas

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
}
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Token, X-Admin-Token, X-Requested-With');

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

$https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_name('AGAE360');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $https,
    'httponly' => true,
    'samesite' => 'Lax',
]);
session_start();

if (isset($_SESSION['usuario']) && time() - ($_SESSION['ultimo'] ?? 0) > DURACION_SESION) {
    $_SESSION = [];
    session_destroy();
    session_start();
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

define('AGAE_AUTH_LIB', true);
require_once __DIR__ . '/lib-auth-sesion.php';

/** Token de SESIÓN (typ "sesion"). Ver lib-auth-sesion.php. */
function emitirTokenFirmado(array $usuarioPublico): string
{
    return sesionEmitirToken($usuarioPublico);
}

/**
 * Token de ENLACE para crear/restablecer contraseña (emitido por auth-email.php y enviado al correo).
 * SEGURIDAD: se rechazan los tokens de SESIÓN (tienen `sub` o `typ: sesion`). Antes ambos tipos eran
 * intercambiables y un token de sesión permitía cambiar la contraseña de la cuenta.
 */
function verificarTokenEnlaceClave(string $token): ?array
{
    $payload = tokenFirmadoDecodificar($token);
    if ($payload === null) return null;
    $tipo = (string) ($payload['typ'] ?? '');
    if ($tipo !== '' && $tipo !== 'enlace') return null;
    if (array_key_exists('sub', $payload) || !array_key_exists('usuario', $payload)) return null;
    return $payload;
}

/** ¿La petición trae un token válido de Super-Administrador? (emitido por admin-master.php) */
function esPeticionSuperAdmin(): bool
{
    return adminPeticionValida();
}

function validarPoliticaClave(string $clave): ?string
{
    $c = trim($clave);
    if (strlen($c) < 8) {
        return 'La contraseña debe tener al menos 8 caracteres.';
    }
    if (!preg_match('/[A-Z]/', $c)) {
        return 'La contraseña debe incluir al menos una letra mayúscula (A-Z).';
    }
    if (!preg_match('/[a-zA-Z]/', $c) || !preg_match('/[0-9]/', $c)) {
        return 'La contraseña debe ser alfanumérica (incluir letras y al menos un número 0-9).';
    }
    if (!preg_match('/[^a-zA-Z0-9\s]/', $c)) {
        return 'La contraseña debe incluir al menos un carácter especial (ej. *, $, #, !, @, %, &, .).';
    }
    return null;
}

function leerJsonProtegido(string $ruta): array
{
    if (!is_file($ruta)) return [];
    $texto = (string) @file_get_contents($ruta);
    if ($texto === '') return [];

    $pos = strpos($texto, '{');
    if ($pos === false) return [];
    $datos = json_decode(substr($texto, $pos), true);
    return is_array($datos['usuarios'] ?? null) ? $datos['usuarios'] : [];
}

/** Cuentas combinadas: data-usuarios-clientes.php (prioridad alta) + usuarios.php base. */
function cargarUsuarios(): array
{
    $clientes = leerJsonProtegido(__DIR__ . '/data-usuarios-clientes.php');
    $base = leerJsonProtegido(__DIR__ . '/usuarios.php');
    return array_merge($clientes, $base);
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

function normalizarNitBase(string $nitRaw): string
{
    $trim = trim($nitRaw);
    // Un correo electrónico NUNCA es un NIT (evita que jtorrs22@gmail.com se convierta en NIT "22")
    if ($trim === '' || str_contains($trim, '@')) {
        return '';
    }
    $limpio = preg_replace('/^admin\./i', '', $trim) ?? '';
    $sinDv = explode('-', $limpio)[0] ?? $limpio;
    $soloDigitos = preg_replace('/[^0-9]/', '', $sinDv) ?? '';
    return strlen($soloDigitos) > 9 ? substr($soloDigitos, 0, 9) : $soloDigitos;
}

function extraerNitUsuario(array $u): string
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

function leerConfigSuperAdmin(): array
{
    $ruta = __DIR__ . '/data-superadmin-config.php';
    if (!is_file($ruta)) return [];
    $texto = (string) @file_get_contents($ruta);
    $pos = strpos($texto, '{');
    if ($pos === false) return [];
    $datos = json_decode(substr($texto, $pos), true);
    return is_array($datos) ? $datos : [];
}

function limpiarBajaSuperAdmin(string $nitBase, string $email): void
{
    $ruta = __DIR__ . '/data-superadmin-config.php';
    if (!is_file($ruta)) return;
    superAdminConfigBloquear();
    $cfg = leerConfigSuperAdmin();
    if (empty($cfg)) return;
    $cambio = false;
    $emailLimpio = strtolower(trim($email));

    if ($nitBase !== '' && isset($cfg['cuentasEliminadas'][$nitBase])) {
        unset($cfg['cuentasEliminadas'][$nitBase]);
        $cambio = true;
    }
    if ($emailLimpio !== '' && isset($cfg['correosEliminados'][$emailLimpio])) {
        unset($cfg['correosEliminados'][$emailLimpio]);
        $cambio = true;
    }
    // Si el correo tenía números (ej. jtorrs22@gmail.com -> "22") que quedaron en cuentasEliminadas de una prueba anterior, limpiarlos también
    if ($emailLimpio !== '') {
        $digitosEnEmail = preg_replace('/[^0-9]/', '', explode('@', $emailLimpio)[0] ?? '') ?? '';
        if ($digitosEnEmail !== '' && isset($cfg['cuentasEliminadas'][$digitosEnEmail])) {
            unset($cfg['cuentasEliminadas'][$digitosEnEmail]);
            $cambio = true;
        }
    }
    if ($cambio) {
        superAdminConfigGuardarSeguro($cfg);
    }
}

function coincideIdentificadorUsuario(array $u, string $identificador): bool
{
    $id = strtolower(trim($identificador));
    if ($id === '') return false;

    $uNombre = strtolower(trim((string) ($u['usuario'] ?? '')));
    $uEmail = strtolower(trim((string) ($u['email'] ?? '')));
    $uNitRaw = (string) ($u['nit'] ?? '');
    if ($uNitRaw === '' && str_starts_with($uNombre, 'admin.')) {
        $uNitRaw = substr($uNombre, 6);
    }
    $uNitBase = normalizarNitBase($uNitRaw);
    $uNitFull = preg_replace('/[^0-9]/', '', $uNitRaw) ?? '';

    if ($uNombre !== '' && $uNombre === $id) return true;
    if ($uEmail !== '' && $uEmail === $id) return true;

    $idNitBase = normalizarNitBase($id);
    if ($uNitBase !== '' && $idNitBase !== '' && !str_contains($id, '@')) {
        if ($id === "admin.{$uNitBase}" || $id === $uNitBase || $idNitBase === $uNitBase) {
            return true;
        }
    }
    if ($uNitFull !== '' && ($id === "admin.{$uNitFull}" || $id === $uNitFull)) {
        return true;
    }

    return false;
}

function verificarConflictoCorreo(string $emailRaw, string $nitRaw = '', string $empresaRaw = ''): ?array
{
    $email = strtolower(trim($emailRaw));
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return null;
    }
    $nitBase = normalizarNitBase($nitRaw);
    $empresaLimpia = strtolower(trim($empresaRaw));
    $cfgAdmin = leerConfigSuperAdmin();
    $nitsEliminados = is_array($cfgAdmin['cuentasEliminadas'] ?? null) ? $cfgAdmin['cuentasEliminadas'] : [];
    $correosEliminados = is_array($cfgAdmin['correosEliminados'] ?? null) ? $cfgAdmin['correosEliminados'] : [];

    if (isset($correosEliminados[$email])) {
        return null;
    }

    foreach (cargarUsuarios() as $item) {
        $itemEmail = strtolower(trim((string) ($item['email'] ?? '')));
        if ($itemEmail === '' || $itemEmail !== $email) {
            continue;
        }
        $itemNitBase = extraerNitUsuario($item);
        if ($itemNitBase !== '' && isset($nitsEliminados[$itemNitBase])) {
            continue;
        }
        $itemEmpresa = trim((string) ($item['empresa'] ?? 'otra empresa'));
        $itemEmpresaLimpia = strtolower($itemEmpresa);

        // Si el correo ya pertenece a otro NIT distinto -> Conflicto
        if ($nitBase !== '' && $itemNitBase !== '' && $nitBase !== $itemNitBase) {
            return [
                'codigo' => 'CORREO_EN_USO',
                'empresa' => $itemEmpresa,
                'nit' => $itemNitBase,
                'error' => "Correo utilizado por otro usuario: El correo {$email} ya se encuentra registrado para la empresa \"{$itemEmpresa}\" (NIT {$itemNitBase}). No se pueden caracterizar dos empresas con el mismo correo."
            ];
        }

        // Si el correo pertenece a otra razón social distinta (o aún no ha puesto el mismo NIT) -> Conflicto
        if (
            $nitBase === '' ||
            ($empresaLimpia !== '' && $empresaLimpia !== 'mi empresa' && $itemEmpresaLimpia !== '' && $itemEmpresaLimpia !== 'empresa cliente' && $itemEmpresaLimpia !== 'mi empresa' && $empresaLimpia !== $itemEmpresaLimpia && $nitBase !== $itemNitBase)
        ) {
            return [
                'codigo' => 'CORREO_EN_USO',
                'empresa' => $itemEmpresa,
                'nit' => $itemNitBase,
                'error' => "Correo utilizado por otro usuario: El correo {$email} ya está registrado por otro usuario ({$itemEmpresa}). Por favor utiliza un correo electrónico diferente."
            ];
        }
    }

    return null;
}

function guardarUsuarioUnificado(array $datosUsuario): array
{
    $rutaClientes = __DIR__ . '/data-usuarios-clientes.php';
    superAdminConfigBloquear(); // leer → modificar → guardar cuentas sin choques (se suelta al final)
    $actuales = leerJsonProtegido($rutaClientes);

    $usuarioRaw = strtolower(trim((string) ($datosUsuario['usuario'] ?? '')));
    $email = strtolower(trim((string) ($datosUsuario['email'] ?? '')));
    $nitRaw = trim((string) ($datosUsuario['nit'] ?? ''));
    if ($nitRaw === '' && str_starts_with($usuarioRaw, 'admin.')) {
        $nitRaw = substr($usuarioRaw, 6);
    }
    $nitBase = normalizarNitBase($nitRaw);
    $usuarioCanonico = ($nitBase !== '' && (str_starts_with($usuarioRaw, 'admin.') || $usuarioRaw === '' || $usuarioRaw === $email))
        ? "admin.{$nitBase}"
        : ($usuarioRaw ?: ($email ?: "admin.{$nitBase}"));

    $clavePlanaOHash = trim((string) ($datosUsuario['clave'] ?? ''));
    $hashClave = '';
    if ($clavePlanaOHash !== '') {
        $hashClave = str_starts_with($clavePlanaOHash, 'pbkdf2_sha256$')
            ? $clavePlanaOHash
            : hashearClavePbkdf2($clavePlanaOHash);
    }

    // Buscar si ya existía el registro DE LA MISMA EMPRESA (mismo NIT) o un registro residual del mismo correo para actualizarlo
    $cfgSuper = leerConfigSuperAdmin();
    $nitsBorrados = is_array($cfgSuper['cuentasEliminadas'] ?? null) ? $cfgSuper['cuentasEliminadas'] : [];
    $previo = null;
    $filtrados = [];
    foreach ($actuales as $item) {
        $itemNitBase = extraerNitUsuario($item);
        $itemEmail = strtolower(trim((string) ($item['email'] ?? '')));
        // Si es un registro viejo cuyo NIT estaba en cuentasEliminadas y tenía este mismo correo, descartarlo para no dejar rastro
        if ($itemNitBase !== '' && $itemNitBase !== $nitBase && isset($nitsBorrados[$itemNitBase]) && $email !== '' && $itemEmail === $email) {
            continue;
        }
        // Misma cuenta = mismo usuario o mismo correo (y NIT compatible). Antes bastaba el mismo NIT, por lo
        // que crear un usuario adicional de la empresa REEMPLAZABA la cuenta del administrador principal.
        $itemUsuario = strtolower(trim((string) ($item['usuario'] ?? '')));
        $nitCompatible = ($nitBase === '' || $itemNitBase === '' || $nitBase === $itemNitBase);
        $esMismaCuenta = $nitCompatible && (
            ($itemUsuario !== '' && $itemUsuario === $usuarioCanonico) ||
            ($email !== '' && $itemEmail === $email)
        );
        $esMismoUsuarioSinNit = ($nitBase === '' && $itemNitBase === '' && (
            coincideIdentificadorUsuario($item, $usuarioCanonico) ||
            ($email !== '' && coincideIdentificadorUsuario($item, $email))
        ));

        if ($esMismaCuenta || $esMismoUsuarioSinNit) {
            if ($previo === null) {
                $previo = $item;
            }
        } else {
            $filtrados[] = $item;
        }
    }

    if ($previo !== null && $nitBase === '' && !empty($previo['nit'])) {
        $nitBase = normalizarNitBase((string) $previo['nit']);
        if (str_starts_with((string) ($previo['usuario'] ?? ''), 'admin.')) {
            $usuarioCanonico = "admin.{$nitBase}";
        }
    }

    $registroFinal = [
        'usuario' => $usuarioCanonico,
        'email' => $email !== '' ? $email : (string) ($previo['email'] ?? ''),
        'clave' => $hashClave !== '' ? $hashClave : (string) ($previo['clave'] ?? ''),
        'nombre' => !empty($datosUsuario['nombre']) && $datosUsuario['nombre'] !== 'Usuario'
            ? trim((string) $datosUsuario['nombre'])
            : (string) ($previo['nombre'] ?? 'Gerente General'),
        'empresa' => !empty($datosUsuario['empresa']) && $datosUsuario['empresa'] !== 'Empresa Cliente'
            ? trim((string) $datosUsuario['empresa'])
            : (string) ($previo['empresa'] ?? 'Empresa Cliente'),
        'cargo' => !empty($datosUsuario['cargo'])
            ? trim((string) $datosUsuario['cargo'])
            : (string) ($previo['cargo'] ?? 'Gerente General / Administrador'),
        'nit' => $nitBase !== '' ? $nitBase : (string) ($previo['nit'] ?? ''),
        'rol' => (string) ($datosUsuario['rol'] ?? ($previo['rol'] ?? 'cliente')),
        'activo' => isset($datosUsuario['activo']) ? (bool) $datosUsuario['activo'] : (bool) ($previo['activo'] ?? true),
        'motivoBloqueo' => (string) ($datosUsuario['motivoBloqueo'] ?? ($previo['motivoBloqueo'] ?? '')),
        'creado' => (string) ($previo['creado'] ?? date('c')),
        'actualizado' => date('c')
    ];

    array_unshift($filtrados, $registroFinal);

    $contenidoGuardar = "<?php http_response_code(404); exit; ?>\n" . json_encode(
        ['usuarios' => array_slice($filtrados, 0, 1000)],
        JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
    );
    archivoDatosEscribirAtomico($rutaClientes, $contenidoGuardar);

    limpiarBajaSuperAdmin((string) $registroFinal['nit'], (string) $registroFinal['email']);
    superAdminConfigLiberar(); // cuentas guardadas: soltar el bloqueo antes de responder

    // Limpiar posible bloqueo de intentos de login por IP
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'desconocida';
    $registroIntentos = sys_get_temp_dir() . '/agae360_intentos_' . md5($ip);
    @unlink($registroIntentos);

    return $registroFinal;
}

function publico(array $u): array
{
    $nit = (string) ($u['nit'] ?? '');
    if ($nit === '' && str_starts_with((string) ($u['usuario'] ?? ''), 'admin.')) {
        $nit = normalizarNitBase(substr((string) $u['usuario'], 6));
    }
    return [
        'usuario' => $u['usuario'] ?? '',
        'email' => $u['email'] ?? '',
        'nombre' => $u['nombre'] ?? 'Gerente General',
        'empresa' => $u['empresa'] ?? 'Empresa Cliente',
        'cargo' => $u['cargo'] ?? 'Gerente General / Administrador',
        'rol' => $u['rol'] ?? 'cliente',
        'nit' => $nit,
        'modulosPermitidos' => $u['modulosPermitidos'] ?? null,
    ];
}

$accion = $_GET['accion'] ?? '';
$metodo = $_SERVER['REQUEST_METHOD'] ?? '';

if ($accion === 'sesion') {
    // SEGURIDAD: los datos de la cuenta y un token nuevo SOLO se entregan si la petición ya está
    // autenticada como ESE usuario (token de sesión vigente o cookie de sesión PHP). Antes bastaba
    // con enviar ?usuario=… para recibir un token válido de cualquier empresa.
    $sesionToken = sesionVerificarToken();
    $sesionCookie = is_array($_SESSION['usuario'] ?? null) ? $_SESSION['usuario'] : null;
    $idAutenticado = $sesionToken !== null
        ? strtolower(trim((string) $sesionToken['sub']))
        : strtolower(trim((string) ($sesionCookie['usuario'] ?? '')));

    $idConsulta = strtolower(trim((string) ($_GET['usuario'] ?? ''))) ?: $idAutenticado;
    $nitConsulta = normalizarNitBase((string) ($_GET['nit'] ?? ($sesionToken['nit'] ?? ($sesionCookie['nit'] ?? $idConsulta))));

    $cfgAdmin = leerConfigSuperAdmin();
    $nitsEliminados = is_array($cfgAdmin['cuentasEliminadas'] ?? null) ? $cfgAdmin['cuentasEliminadas'] : [];
    $empresasBloqueadas = is_array($cfgAdmin['empresasBloqueadas'] ?? null) ? $cfgAdmin['empresasBloqueadas'] : [];

    if ($nitConsulta !== '' && isset($nitsEliminados[$nitConsulta])) {
        $_SESSION = [];
        @session_destroy();
        responder(410, [
            'ok' => false,
            'eliminada' => true,
            'error' => 'Esta cuenta empresarial fue eliminada del sistema por el administrador.'
        ]);
    }

    if ($nitConsulta !== '' && isset($empresasBloqueadas[$nitConsulta])) {
        $motivoCfg = trim((string) $empresasBloqueadas[$nitConsulta]);
        $_SESSION = [];
        @session_destroy();
        responder(403, [
            'ok' => false,
            'bloqueada' => true,
            'motivoBloqueo' => $motivoCfg ?: 'Suspensión administrativa del servicio.',
            'error' => 'Acceso suspendido por Administración AGAE SOLUTIONS. Motivo: ' . ($motivoCfg ?: 'Suspensión administrativa del servicio.')
        ]);
    }

    if ($idConsulta === '') {
        responder(200, ['ok' => false, 'authenticated' => false]);
    }

    foreach (cargarUsuarios() as $u) {
        if (coincideIdentificadorUsuario($u, $idConsulta)) {
            $uNit = extraerNitUsuario($u);
            if ($uNit !== '' && isset($nitsEliminados[$uNit])) {
                $_SESSION = [];
                @session_destroy();
                responder(410, [
                    'ok' => false,
                    'eliminada' => true,
                    'error' => 'Esta cuenta empresarial fue eliminada del sistema por el administrador.'
                ]);
            }
            if (!($u['activo'] ?? true) || ($uNit !== '' && isset($empresasBloqueadas[$uNit]))) {
                $motivo = trim((string) ($empresasBloqueadas[$uNit] ?? ($u['motivoBloqueo'] ?? '')));
                $_SESSION = [];
                @session_destroy();
                responder(403, [
                    'ok' => false,
                    'bloqueada' => true,
                    'empresa' => $u['empresa'] ?? '',
                    'motivoBloqueo' => $motivo ?: 'Suspensión administrativa del servicio.',
                    'error' => 'Acceso suspendido por Administración AGAE SOLUTIONS. Motivo: ' . ($motivo ?: 'Suspensión administrativa del servicio.')
                ]);
            }
        }
    }

    // Cuenta activa: solo se confirma la sesión si la petición está autenticada, y se responde con
    // la cuenta EXACTA del token/cookie (una empresa puede tener varios usuarios con el mismo NIT).
    if ($idAutenticado !== '') {
        foreach (cargarUsuarios() as $u) {
            if (strtolower(trim((string) ($u['usuario'] ?? ''))) !== $idAutenticado) continue;
            $uNit = extraerNitUsuario($u);
            if (!($u['activo'] ?? true) || ($uNit !== '' && (isset($nitsEliminados[$uNit]) || isset($empresasBloqueadas[$uNit])))) {
                break;
            }
            $_SESSION['ultimo'] = time();
            $pub = publico($u);
            $_SESSION['usuario'] = $pub;
            // Token renovado (sesión deslizante de 8 h)
            responder(200, ['ok' => true, 'authenticated' => true, 'usuario' => $pub, 'token' => emitirTokenFirmado($pub)]);
        }
    }

    responder(200, ['ok' => false, 'authenticated' => false]);
}

if ($metodo !== 'POST') responder(405, ['ok' => false, 'error' => 'Método no permitido.']);

if ($accion === 'salir') {
    $_SESSION = [];
    session_destroy();
    responder(200, ['ok' => true]);
}

// Validar si un correo electrónico ya está siendo utilizado por otra empresa / usuario
if ($accion === 'validar_disponibilidad') {
    $entrada = json_decode((string) file_get_contents('php://input'), true);
    $email = strtolower(trim((string) ($entrada['email'] ?? '')));
    $nit = trim((string) ($entrada['nit'] ?? ''));
    $empresa = trim((string) ($entrada['empresa'] ?? ''));

    $conflicto = verificarConflictoCorreo($email, $nit, $empresa);
    if ($conflicto !== null) {
        responder(409, [
            'ok' => false,
            'disponible' => false,
            'codigo' => $conflicto['codigo'],
            'empresaExistente' => $conflicto['empresa'],
            'nitExistente' => $conflicto['nit'],
            'error' => $conflicto['error']
        ]);
    }

    responder(200, [
        'ok' => true,
        'disponible' => true
    ]);
}

// Verificar validez de un token de enlace de creación/restablecimiento de contraseña
if ($accion === 'verificar_token_clave') {
    $entrada = json_decode((string) file_get_contents('php://input'), true);
    $token = trim((string) ($entrada['token'] ?? ''));
    $datos = verificarTokenEnlaceClave($token);
    if ($datos === null) {
        responder(400, [
            'ok' => false,
            'error' => 'El enlace de seguridad es inválido o ha expirado. Por favor solicita un nuevo enlace en "¿Olvidaste tu contraseña?".'
        ]);
    }
    responder(200, [
        'ok' => true,
        'datos' => [
            'usuario' => $datos['usuario'] ?? '',
            'email' => $datos['email'] ?? '',
            'nombre' => $datos['nombre'] ?? 'Gerente General',
            'empresa' => $datos['empresa'] ?? 'Mi Empresa',
            'cargo' => $datos['cargo'] ?? 'Gerente General / Administrador',
            'nit' => $datos['nit'] ?? ''
        ]
    ]);
}

// Establecer la contraseña definida por el propio usuario desde el enlace enviado al correo
if ($accion === 'establecer_clave_enlace') {
    $entrada = json_decode((string) file_get_contents('php://input'), true);
    $token = trim((string) ($entrada['token'] ?? ''));
    $nuevaClave = trim((string) ($entrada['clave'] ?? ''));

    $datosToken = verificarTokenEnlaceClave($token);
    if ($datosToken === null) {
        responder(400, [
            'ok' => false,
            'error' => 'El enlace es inválido o ha expirado. Solicita uno nuevo desde la pantalla de inicio de sesión.'
        ]);
    }

    $errorPolitica = validarPoliticaClave($nuevaClave);
    if ($errorPolitica !== null) {
        responder(422, ['ok' => false, 'error' => $errorPolitica]);
    }

    $guardado = guardarUsuarioUnificado([
        'usuario' => $datosToken['usuario'] ?? '',
        'email' => $datosToken['email'] ?? '',
        'clave' => $nuevaClave,
        'nombre' => $datosToken['nombre'] ?? 'Gerente General',
        'empresa' => $datosToken['empresa'] ?? 'Empresa Cliente',
        'cargo' => $datosToken['cargo'] ?? 'Gerente General / Administrador',
        'nit' => $datosToken['nit'] ?? '',
        'rol' => 'cliente'
    ]);

    $pub = publico($guardado);
    responder(200, [
        'ok' => true,
        'mensaje' => 'Tu contraseña ha sido creada y guardada exitosamente.',
        'usuario' => $pub
    ]);
}

// Registro seguro de cuenta aprovisionada por caracterización/compra (NO inicia sesión automáticamente)
if ($accion === 'registrar_cliente') {
    $entrada = json_decode((string) file_get_contents('php://input'), true);
    $usuario = strtolower(trim((string) ($entrada['usuario'] ?? '')));
    $email = strtolower(trim((string) ($entrada['email'] ?? '')));
    $clave = trim((string) ($entrada['clave'] ?? ''));
    $nombre = trim((string) ($entrada['nombre'] ?? 'Administrador'));
    $empresa = trim((string) ($entrada['empresa'] ?? 'Mi Empresa'));
    $cargo = trim((string) ($entrada['cargo'] ?? 'Gerente / Responsable SG-SST'));
    $nit = trim((string) ($entrada['nit'] ?? ''));

    if ($usuario === '' && $email === '' && $nit === '') {
        responder(400, ['ok' => false, 'error' => 'Datos de cuenta inválidos.']);
    }

    $conflicto = verificarConflictoCorreo($email, $nit ?: $usuario, $empresa);
    if ($conflicto !== null) {
        responder(409, [
            'ok' => false,
            'codigo' => $conflicto['codigo'],
            'error' => $conflicto['error']
        ]);
    }

    // SEGURIDAD: sin autenticación solo se pueden crear cuentas NUEVAS. Antes, enviar el NIT de una
    // empresa existente con otro correo y otra clave sobrescribía la cuenta (toma de control).
    // Modificar una cuenta existente o crear usuarios adicionales de una empresa requiere la sesión de
    // esa misma empresa (o del mismo usuario) o un token de Super-Administrador.
    $nitSolicitado = normalizarNitBase($nit !== '' ? $nit : $usuario);
    $usuarioSolicitado = $usuario !== '' ? $usuario : $email;
    $cfgRegistro = leerConfigSuperAdmin();
    $nitsBorradosRegistro = is_array($cfgRegistro['cuentasEliminadas'] ?? null) ? $cfgRegistro['cuentasEliminadas'] : [];
    $cuentaExistente = false;
    foreach (cargarUsuarios() as $item) {
        $itemNit = extraerNitUsuario($item);
        if ($itemNit !== '' && isset($nitsBorradosRegistro[$itemNit])) continue; // empresa dada de baja
        $itemUsuario = strtolower(trim((string) ($item['usuario'] ?? '')));
        $itemEmail = strtolower(trim((string) ($item['email'] ?? '')));
        if (
            ($nitSolicitado !== '' && $itemNit === $nitSolicitado) ||
            ($usuarioSolicitado !== '' && $itemUsuario === $usuarioSolicitado) ||
            ($email !== '' && $itemEmail === $email)
        ) {
            $cuentaExistente = true;
            break;
        }
    }
    if ($cuentaExistente && !esPeticionSuperAdmin()) {
        $sesionRegistro = sesionVerificarToken();
        $sesionNit = $sesionRegistro !== null ? normalizarNitBase((string) ($sesionRegistro['nit'] ?? '')) : '';
        $sesionSub = $sesionRegistro !== null ? strtolower(trim((string) $sesionRegistro['sub'])) : '';
        $autorizado = $sesionRegistro !== null && (
            ($nitSolicitado !== '' && $sesionNit === $nitSolicitado) ||
            ($nitSolicitado === '' && $sesionSub !== '' && ($sesionSub === $usuarioSolicitado || $sesionSub === $email))
        );
        if (!$autorizado) {
            responder(409, [
                'ok' => false,
                'codigo' => 'CUENTA_EXISTENTE',
                'error' => 'Esta empresa o usuario ya tiene una cuenta registrada. Inicia sesión o usa "¿Olvidaste tu contraseña?" para recuperar el acceso.'
            ]);
        }
    }

    $guardado = guardarUsuarioUnificado([
        'usuario' => $usuario,
        'email' => $email,
        'clave' => $clave,
        'nombre' => $nombre,
        'empresa' => $empresa,
        'cargo' => $cargo,
        'nit' => $nit,
        'rol' => 'cliente'
    ]);

    $pub = publico($guardado);
    responder(200, [
        'ok' => true,
        'registrado' => true,
        'usuario' => $pub
    ]);
}

if ($accion !== 'ingresar') responder(400, ['ok' => false, 'error' => 'Acción no válida.']);

// Límite de intentos fallidos por IP.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'desconocida';
$registro = sys_get_temp_dir() . '/agae360_intentos_' . md5($ip);
$ahora = time();
$fallos = array_filter(
    array_map('intval', is_file($registro) ? (array) file($registro, FILE_IGNORE_NEW_LINES) : []),
    fn (int $t) => $t > $ahora - VENTANA_INTENTOS
);
if (count($fallos) >= MAX_INTENTOS) {
    responder(429, ['ok' => false, 'error' => 'Demasiados intentos. Espera unos minutos o restablece tu contraseña.']);
}

$entrada = json_decode((string) file_get_contents('php://input'), true);
$usuario = strtolower(trim((string) ($entrada['usuario'] ?? '')));
$clave = trim((string) ($entrada['clave'] ?? ''));

$encontrado = null;
$bloqueadoSinValidarClave = null;
$cfgAdminLogin = leerConfigSuperAdmin();
$nitsEliminadosLogin = is_array($cfgAdminLogin['cuentasEliminadas'] ?? null) ? $cfgAdminLogin['cuentasEliminadas'] : [];
$empresasBloqueadasLogin = is_array($cfgAdminLogin['empresasBloqueadas'] ?? null) ? $cfgAdminLogin['empresasBloqueadas'] : [];
$nitIntentoLogin = normalizarNitBase($usuario);

// 1. Buscar primero en las cuentas de usuarios activas (priorizando empresas activas recién creadas)
$coincidenciasUsuario = [];
foreach (cargarUsuarios() as $u) {
    if (coincideIdentificadorUsuario($u, $usuario)) {
        $coincidenciasUsuario[] = $u;
    }
}

foreach ($coincidenciasUsuario as $u) {
    $uNit = extraerNitUsuario($u);
    $uEmail = strtolower(trim((string) ($u['email'] ?? '')));

    // Si la cuenta existe en data-usuarios-clientes.php, limpiar cualquier rastro antiguo de baja sobre este correo
    if ($uEmail !== '') {
        limpiarBajaSuperAdmin('', $uEmail);
    }

    if ($uNit !== '' && isset($nitsEliminadosLogin[$uNit])) {
        // Si además no hay ninguna otra cuenta activa con este identificador, se reportará abajo
        continue;
    }

    if (!($u['activo'] ?? true) || ($uNit !== '' && isset($empresasBloqueadasLogin[$uNit]))) {
        $u['motivoBloqueo'] = $empresasBloqueadasLogin[$uNit] ?? ($u['motivoBloqueo'] ?? '');
        $bloqueadoSinValidarClave = $u;
    }

    if (claveValida($clave, (string) ($u['clave'] ?? ''))) {
        $encontrado = $u;
        if ($uNit !== '' || $uEmail !== '') {
            limpiarBajaSuperAdmin($uNit, $uEmail);
        }
        break;
    }
}

// 2. Solo si NO existe ninguna empresa activa con ese usuario/correo, verificar si fue eliminada o bloqueada por NIT directo
if ($encontrado === null && $bloqueadoSinValidarClave === null && empty($coincidenciasUsuario)) {
    if ($nitIntentoLogin !== '' && isset($nitsEliminadosLogin[$nitIntentoLogin])) {
        responder(410, [
            'ok' => false,
            'eliminada' => true,
            'error' => 'Esta cuenta empresarial fue eliminada del sistema. Si necesitas registrarla nuevamente, realiza el proceso de caracterización.'
        ]);
    }

    if ($nitIntentoLogin !== '' && isset($empresasBloqueadasLogin[$nitIntentoLogin])) {
        $motivoCfg = trim((string) $empresasBloqueadasLogin[$nitIntentoLogin]);
        responder(403, [
            'ok' => false,
            'bloqueada' => true,
            'motivoBloqueo' => $motivoCfg ?: 'Suspensión administrativa del servicio.',
            'error' => 'Tu empresa se encuentra bloqueada por Administración AGAE SOLUTIONS. Motivo: ' . ($motivoCfg ?: 'Suspensión administrativa del servicio.')
        ]);
    }
}

if ($bloqueadoSinValidarClave !== null) {
    $motivo = trim((string) ($bloqueadoSinValidarClave['motivoBloqueo'] ?? ''));
    responder(403, [
        'ok' => false,
        'bloqueada' => true,
        'empresa' => $bloqueadoSinValidarClave['empresa'] ?? '',
        'motivoBloqueo' => $motivo ?: 'Suspensión administrativa del servicio.',
        'error' => 'Tu empresa se encuentra bloqueada por Administración AGAE SOLUTIONS.' . ($motivo !== '' ? " Motivo: {$motivo}" : ' Comunícate con soporte para reactivar tu servicio.')
    ]);
}

if ($encontrado === null) {
    $fallos[] = $ahora;
    @file_put_contents($registro, implode("\n", $fallos));
    usleep(300000);
    responder(401, ['ok' => false, 'error' => 'Usuario o contraseña incorrectos. Si aún no has creado tu contraseña, usa el enlace enviado a tu correo o haz clic en "¿Olvidaste tu contraseña?".']);
}
if (!($encontrado['activo'] ?? true)) {
    $motivo = trim((string) ($encontrado['motivoBloqueo'] ?? ''));
    responder(403, [
        'ok' => false,
        'bloqueada' => true,
        'empresa' => $encontrado['empresa'] ?? '',
        'motivoBloqueo' => $motivo ?: 'Suspensión administrativa del servicio.',
        'error' => 'Tu empresa se encuentra bloqueada por Administración AGAE SOLUTIONS.' . ($motivo !== '' ? " Motivo: {$motivo}" : ' Comunícate con soporte para reactivar tu servicio.')
    ]);
}

session_regenerate_id(true);
$pub = publico($encontrado);
$_SESSION['usuario'] = $pub;
$_SESSION['ultimo'] = $ahora;
@unlink($registro);

responder(200, [
    'ok' => true,
    'usuario' => $pub,
    'token' => emitirTokenFirmado($pub)
]);

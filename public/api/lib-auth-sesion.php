<?php
/**
 * AGAE SOLUTIONS — Tokens de sesión de clientes y llave de empresa (tenant), compartidos por la API.
 *
 * - Token de sesión: "<payload base64url>.<HMAC-SHA256>", firmado con el secreto de `data-jwt-secret.php`.
 *   Lleva `typ: "sesion"` para que NUNCA pueda usarse como enlace de contraseña (y viceversa).
 * - El navegador lo envía en `Authorization: Bearer <token>` (o `X-Auth-Token`).
 * - `tenantClaveDeSesion()` replica EXACTAMENTE `getSessionTenantKey()` de
 *   `src/lib/characterization-draft.ts`: si se cambia una, cambiar la otra.
 */
declare(strict_types=1);

// Este archivo solo se incluye; quien lo incluye define AGAE_AUTH_LIB antes del require.
if (!defined('AGAE_AUTH_LIB')) {
    http_response_code(404);
    exit;
}

const SESION_DURACION_SEG = 28800; // 8 horas (se renueva al verificar la sesión)

function sesionLeerSecreto(): string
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

function sesionB64(string $datos): string
{
    return rtrim(strtr(base64_encode($datos), '+/', '-_'), '=');
}

/** Decodifica y valida firma + expiración de cualquier token firmado. Devuelve el payload o null. */
function tokenFirmadoDecodificar(string $token): ?array
{
    $partes = explode('.', trim($token));
    if (count($partes) !== 2) return null;
    [$b64, $firmaRecibida] = $partes;
    $firmaEsperada = sesionB64(hash_hmac('sha256', $b64, sesionLeerSecreto(), true));
    if (!hash_equals($firmaEsperada, $firmaRecibida)) return null;
    $json = base64_decode(strtr($b64, '-_', '+/'), true);
    if ($json === false) return null;
    $payload = json_decode($json, true);
    if (!is_array($payload)) return null;
    if (empty($payload['exp']) || time() > (int) $payload['exp']) return null;
    return $payload;
}

/** Emite un token de sesión para un usuario público (salida de publico() en auth.php). */
function sesionEmitirToken(array $usuarioPublico): string
{
    $payload = [
        'typ' => 'sesion',
        'sub' => (string) ($usuarioPublico['usuario'] ?? ''),
        'email' => (string) ($usuarioPublico['email'] ?? ''),
        'nit' => (string) ($usuarioPublico['nit'] ?? ''),
        'empresa' => (string) ($usuarioPublico['empresa'] ?? ''),
        'rol' => (string) ($usuarioPublico['rol'] ?? 'cliente'),
        'iat' => time(),
        'exp' => time() + SESION_DURACION_SEG
    ];
    $b64 = sesionB64((string) json_encode($payload));
    return $b64 . '.' . sesionB64(hash_hmac('sha256', $b64, sesionLeerSecreto(), true));
}

/** Lee el token enviado por el navegador (Authorization: Bearer … o X-Auth-Token). */
function sesionTokenDesdeCabeceras(): string
{
    $candidatos = [
        $_SERVER['HTTP_AUTHORIZATION'] ?? '',
        $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '',
        $_SERVER['HTTP_X_AUTH_TOKEN'] ?? '',
    ];
    if (function_exists('getallheaders')) {
        foreach ((array) getallheaders() as $k => $v) {
            $kl = strtolower((string) $k);
            if ($kl === 'authorization' || $kl === 'x-auth-token') $candidatos[] = (string) $v;
        }
    }
    foreach ($candidatos as $c) {
        $t = trim(preg_replace('/^Bearer\s+/i', '', (string) $c) ?? '');
        if ($t !== '') return $t;
    }
    return '';
}

/** Payload de la sesión del cliente si el token es válido y de tipo sesión; null si no. */
function sesionVerificarToken(?string $token = null): ?array
{
    $token = $token ?? sesionTokenDesdeCabeceras();
    if ($token === '') return null;
    $payload = tokenFirmadoDecodificar($token);
    if ($payload === null || ($payload['typ'] ?? '') !== 'sesion') return null;
    if (($payload['sub'] ?? '') === '') return null;
    return $payload;
}

/** ¿La petición trae un token válido de Super-Administrador (cabecera X-Admin-Token)? */
function adminPeticionValida(): bool
{
    $token = trim((string) ($_SERVER['HTTP_X_ADMIN_TOKEN'] ?? ''));
    if ($token === '' && function_exists('getallheaders')) {
        foreach ((array) getallheaders() as $k => $v) {
            if (strtolower((string) $k) === 'x-admin-token') {
                $token = trim((string) $v);
                break;
            }
        }
    }
    if ($token === '') return false;
    $payload = tokenFirmadoDecodificar($token);
    // Los tokens de administrador no llevan `typ` (los de sesión y enlace sí)
    return $payload !== null && ($payload['rol'] ?? '') === 'superadmin' && !isset($payload['typ']);
}

/**
 * Llave canónica de empresa. Réplica de normalizeNitKey() (characterization-draft.ts):
 * - Con forma de NIT → dígitos antes del guion (máx. 9).
 * - Si no → minúsculas alfanuméricas ("prueba2" sigue siendo "prueba2").
 */
function tenantClaveNormalizada(string $valor): string
{
    $limpio = preg_replace('/^admin\./i', '', trim($valor)) ?? '';
    if ($limpio === '') return '';
    if (preg_match('/^(?:nit[\s.:#-]*)?\d[\d\s.,]*(?:-\s*\d+)?$/i', $limpio)) {
        $sinPrefijo = preg_replace('/^nit[\s.:#-]*/i', '', $limpio) ?? $limpio;
        $antesGuion = explode('-', $sinPrefijo)[0];
        $digitos = preg_replace('/\D+/', '', $antesGuion) ?? '';
        if ($digitos !== '') {
            return strlen($digitos) > 9 ? substr($digitos, 0, 9) : $digitos;
        }
    }
    return preg_replace('/[^a-z0-9]/', '', strtolower($limpio)) ?? '';
}

/** Algoritmo ANTERIOR (solo dígitos): únicamente para permitir la migración de datos viejos. */
function tenantClaveLegado(string $valor): string
{
    $limpio = preg_replace('/^admin\./i', '', trim($valor)) ?? '';
    $antesGuion = explode('-', $limpio)[0];
    $digitos = preg_replace('/\D+/', '', $antesGuion) ?? '';
    if ($digitos !== '') {
        return strlen($digitos) > 9 ? substr($digitos, 0, 9) : $digitos;
    }
    return preg_replace('/[^a-z0-9]/', '', strtolower($limpio)) ?? '';
}

/** Réplica de getSessionTenantKey(): NIT de la cuenta → usuario → empresa. */
function tenantClaveDeSesion(array $sesion): string
{
    $porNit = tenantClaveNormalizada((string) ($sesion['nit'] ?? ''));
    if ($porNit !== '') return $porNit;
    $porUsuario = tenantClaveNormalizada((string) ($sesion['sub'] ?? ''));
    if ($porUsuario !== '') return $porUsuario;
    return preg_replace('/[^a-z0-9]/', '', strtolower((string) ($sesion['empresa'] ?? ''))) ?? '';
}

/**
 * ¿Un estado guardado bajo una llave antigua pertenece a esta sesión? (réplica de stateBelongsToSession
 * en store.tsx). Se usa solo para permitir LEER llaves antiguas durante la migración.
 */
function tenantEstadoPerteneceASesion(array $estado, array $sesion): bool
{
    $nitSesion = tenantClaveNormalizada((string) ($sesion['nit'] ?? ''));
    $nitEstado = tenantClaveNormalizada((string) ($estado['organization']['nit'] ?? ($estado['characterization']['identification']['nit'] ?? '')));
    if ($nitSesion !== '') {
        return $nitEstado !== '' && $nitEstado === $nitSesion;
    }

    $email = strtolower(trim((string) ($sesion['email'] ?? '')));
    $emailEstado = strtolower(trim((string) ($estado['characterization']['identification']['emailContacto'] ?? '')));
    if ($email !== '' && $emailEstado !== '' && $email === $emailEstado) return true;

    $norm = fn ($s) => preg_replace('/[^a-z0-9]/', '', strtolower((string) $s)) ?? '';
    $empresa = $norm($sesion['empresa'] ?? '');
    if ($empresa === '' || $empresa === 'empresacliente' || $empresa === 'miempresa') return false;
    foreach ([$norm($estado['organization']['name'] ?? ''), $norm($estado['characterization']['identification']['razonSocial'] ?? '')] as $n) {
        if ($n !== '' && ($n === $empresa || str_starts_with($n, $empresa) || str_starts_with($empresa, $n))) {
            return true;
        }
    }
    return false;
}

/**
 * Bloqueo de los archivos de cuentas y configuración (`data-superadmin-config.php` y
 * `data-usuarios-clientes.php`) para la petición: llamarlo ANTES de leer en cualquier acción que los vaya
 * a modificar. Así dos peticiones simultáneas (dos pagos Wompi, un webhook mientras el Super-Admin edita,
 * dos registros) no se pisan: la segunda espera y lee lo que guardó la primera.
 *
 * Es UN SOLO bloqueo para los dos archivos (varias acciones tocan ambos en distinto orden; con dos
 * bloqueos podrían esperarse mutuamente para siempre). Es reentrante: cada Bloquear se empareja con un
 * Liberar, y al terminar la petición se suelta siempre.
 */
function superAdminConfigBloquear(): void
{
    $GLOBALS['agaeConfigLockDepth'] = (int) ($GLOBALS['agaeConfigLockDepth'] ?? 0) + 1;
    if (!empty($GLOBALS['agaeConfigLockHandle'])) return;
    $fh = @fopen(__DIR__ . '/data-superadmin-config.lock', 'c+');
    if ($fh === false) return;
    @flock($fh, LOCK_EX);
    $GLOBALS['agaeConfigLockHandle'] = $fh;
    register_shutdown_function('superAdminConfigLiberarTodo');
}

function superAdminConfigLiberar(): void
{
    $GLOBALS['agaeConfigLockDepth'] = max(0, (int) ($GLOBALS['agaeConfigLockDepth'] ?? 0) - 1);
    if ($GLOBALS['agaeConfigLockDepth'] === 0) superAdminConfigLiberarTodo();
}

function superAdminConfigLiberarTodo(): void
{
    $GLOBALS['agaeConfigLockDepth'] = 0;
    $fh = $GLOBALS['agaeConfigLockHandle'] ?? null;
    if (!$fh) return;
    @flock($fh, LOCK_UN);
    @fclose($fh);
    $GLOBALS['agaeConfigLockHandle'] = null;
}

/** Escribe un archivo de datos de forma atómica (temporal + rename): nunca queda a medio escribir. */
function archivoDatosEscribirAtomico(string $ruta, string $contenido): bool
{
    $tmp = $ruta . '.tmp.' . bin2hex(random_bytes(4));
    if (@file_put_contents($tmp, $contenido) !== false && @rename($tmp, $ruta)) {
        return true;
    }
    @unlink($tmp);
    return @file_put_contents($ruta, $contenido) !== false;
}

/**
 * Guarda `data-usuarios-clientes.php`. Quien lee → modifica → guarda debe llamar antes
 * superAdminConfigBloquear() (lo hace esta función si no, pero entonces la lectura previa quedó fuera).
 */
function usuariosClientesGuardarSeguro(array $usuarios): bool
{
    superAdminConfigBloquear();
    try {
        $contenido = "<?php http_response_code(404); exit; ?>
" . json_encode(
            ['usuarios' => array_values($usuarios)],
            JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_INVALID_UTF8_SUBSTITUTE
        );
        return archivoDatosEscribirAtomico(__DIR__ . '/data-usuarios-clientes.php', $contenido);
    } finally {
        superAdminConfigLiberar();
    }
}

/**
 * Escritura atómica y con bloqueo compartido (flock) para `data-superadmin-config.php`
 * compartida entre `admin-master.php`, `wompi.php`, `auth.php` y `auth-email.php`.
 * Si la petición ya tiene el bloqueo (superAdminConfigBloquear), no lo vuelve a pedir.
 */
function superAdminConfigGuardarSeguro(array $config): bool
{
    $ruta = __DIR__ . '/data-superadmin-config.php';
    $yaBloqueado = !empty($GLOBALS['agaeConfigLockHandle']);
    $fh = false;
    if (!$yaBloqueado) {
        $fh = @fopen(__DIR__ . '/data-superadmin-config.lock', 'c+');
        if ($fh !== false) {
            @flock($fh, LOCK_EX);
        }
    }

    try {
        $enDisco = [];
        if (is_file($ruta)) {
            $texto = (string) @file_get_contents($ruta);
            $pos = strpos($texto, '{');
            if ($pos !== false) {
                $decoded = json_decode(substr($texto, $pos), true);
                if (is_array($decoded)) {
                    $enDisco = $decoded;
                }
            }
        }

        $fusionado = array_merge($enDisco, $config);
        $fusionado['updatedAt'] = date('c');
        $contenido = "<?php http_response_code(404); exit; ?>\n" .
            json_encode($fusionado, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_INVALID_UTF8_SUBSTITUTE);

        $tmp = $ruta . '.tmp.' . bin2hex(random_bytes(4));
        if (@file_put_contents($tmp, $contenido) !== false && @rename($tmp, $ruta)) {
            return true;
        }
        @unlink($tmp);
        return @file_put_contents($ruta, $contenido) !== false;
    } finally {
        if ($fh !== false) {
            @flock($fh, LOCK_UN);
            @fclose($fh);
        }
    }
}

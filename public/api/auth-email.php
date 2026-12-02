<?php
/**
 * Servicio de Envío de Enlaces de Activación y Creación / Restablecimiento de Contraseña - AGAE SOLUTIONS
 * Soporta envío de correos vía SMTP SSL (DonWeb / Ferozo) con plantilla HTML profesional.
 * Acciones:
 *   POST ?accion=enviar_credenciales
 *   POST ?accion=recuperar_clave
 *   POST ?accion=confirmar_cambio
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function responder(int $codigo, array $datos): void
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    responder(405, ['ok' => false, 'error' => 'Método no permitido. Se requiere POST.']);
}

$accion = $_GET['accion'] ?? '';
$entrada = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($entrada)) {
    responder(400, ['ok' => false, 'error' => 'Cuerpo JSON inválido.']);
}

define('AGAE_AUTH_LIB', true);
require_once __DIR__ . '/lib-auth-sesion.php';

// Configuración SMTP
define('AGAE_CORREO', true);
$configArchivo = __DIR__ . '/config-correo.php';
$smtp = is_file($configArchivo) ? (require $configArchivo) : null;

$remitente = 'ventas@agaesolutions.com';
$remitenteNombre = 'AGAE SOLUTIONS • Plataforma Integral 360+';

function obtenerClaveSecretaTokenCorreo(): string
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

function generarTokenEnlaceClave(array $datosCuenta, int $duracionSegundos = 259200): string
{
    $payload = [
        'typ' => 'enlace', // nunca es un token de sesión (ver lib-auth-sesion.php)
        'usuario' => $datosCuenta['usuario'] ?? '',
        'email' => $datosCuenta['email'] ?? '',
        'nombre' => $datosCuenta['nombre'] ?? 'Gerente General',
        'empresa' => $datosCuenta['empresa'] ?? 'Empresa Cliente',
        'cargo' => $datosCuenta['cargo'] ?? 'Gerente General / Administrador',
        'nit' => $datosCuenta['nit'] ?? '',
        'iat' => time(),
        'exp' => time() + $duracionSegundos
    ];
    $b64 = rtrim(strtr(base64_encode((string) json_encode($payload)), '+/', '-_'), '=');
    $firma = rtrim(strtr(base64_encode(hash_hmac('sha256', $b64, obtenerClaveSecretaTokenCorreo(), true)), '+/', '-_'), '=');
    return $b64 . '.' . $firma;
}

function codificarCabeceraMimeUnaLinea(string $texto): string
{
    $limpio = preg_replace('/[\r\n]+/', ' ', trim($texto)) ?? '';
    return '=?UTF-8?B?' . base64_encode($limpio) . '?=';
}

function esCorreoEnrutable(string $email): bool
{
    $limpio = strtolower(trim($email));
    if ($limpio === '' || !filter_var($limpio, FILTER_VALIDATE_EMAIL)) {
        return false;
    }
    $dominiosDemo = [
        'starkinggroup.com.co',
        'starkinggroup.com',
        'empresa.com.co',
        'empresa.com',
        'ejemplo.com',
        'test.com',
        'translogistica.com.co',
        'constructora.com.co',
        'industria.com.co'
    ];
    $partes = explode('@', $limpio);
    $dominio = $partes[1] ?? '';
    return $dominio !== '' && !in_array($dominio, $dominiosDemo, true);
}

/**
 * Construye el cuerpo MIME (multipart/alternative o multipart/mixed si lleva adjuntos PDF)
 * @return array{contentType: string, body: string}
 */
function construirCuerpoMimeCorreo(string $textoPlano, string $html, array $adjuntos = []): array
{
    $altBoundary = 'AGAE_ALT_' . md5((string) microtime(true) . '_alt');

    $bloqueAlt = "--$altBoundary\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . rtrim(chunk_split(base64_encode($textoPlano), 76, "\r\n")) . "\r\n\r\n"
        . "--$altBoundary\r\n"
        . "Content-Type: text/html; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: base64\r\n\r\n"
        . rtrim(chunk_split(base64_encode($html), 76, "\r\n")) . "\r\n\r\n"
        . "--$altBoundary--";

    $adjuntosValidos = [];
    foreach ($adjuntos as $adj) {
        if (!empty($adj['contenidoBase64']) && !empty($adj['nombre'])) {
            $adjuntosValidos[] = $adj;
        }
    }

    if (empty($adjuntosValidos)) {
        return [
            'contentType' => "multipart/alternative; boundary=\"$altBoundary\"",
            'body' => $bloqueAlt
        ];
    }

    $mixedBoundary = 'AGAE_MIXED_' . md5((string) microtime(true) . '_mix');
    $cuerpo = "--$mixedBoundary\r\n"
        . "Content-Type: multipart/alternative; boundary=\"$altBoundary\"\r\n\r\n"
        . $bloqueAlt . "\r\n\r\n";

    foreach ($adjuntosValidos as $adj) {
        $nombreAdj = preg_replace('/[^a-zA-Z0-9._-]/', '_', (string) $adj['nombre']) ?: 'Ticket_SST.pdf';
        $tipoMime = !empty($adj['tipo']) ? (string) $adj['tipo'] : 'application/pdf';
        $b64Limpio = preg_replace('/\s+/', '', (string) $adj['contenidoBase64']) ?? '';

        $cuerpo .= "--$mixedBoundary\r\n"
            . "Content-Type: {$tipoMime}; name=\"{$nombreAdj}\"\r\n"
            . "Content-Disposition: attachment; filename=\"{$nombreAdj}\"\r\n"
            . "Content-Transfer-Encoding: base64\r\n\r\n"
            . rtrim(chunk_split($b64Limpio, 76, "\r\n")) . "\r\n\r\n";
    }

    $cuerpo .= "--$mixedBoundary--";

    return [
        'contentType' => "multipart/mixed; boundary=\"$mixedBoundary\"",
        'body' => $cuerpo
    ];
}

/**
 * Función de envío SMTP seguro por socket SSL
 */
function enviarCorreoSmtp(array $cfg, string $de, string $deNombre, string $para, string $asunto, string $html, string $textoPlano, ?string $replyTo = null, ?string $cc = null, array $adjuntos = []): bool
{
    if (empty($cfg['clave']) || $cfg['clave'] === 'ESCRIBE_AQUI_LA_CLAVE') {
        error_log('auth-email.php: Falta configurar la contraseña en config-correo.php');
        return false;
    }

    $host = $cfg['host'] ?? 'c2622216.ferozo.com';
    $puerto = (int) ($cfg['puerto'] ?? 465);

    $conexion = @stream_socket_client(
        "ssl://{$host}:{$puerto}",
        $errno,
        $errstr,
        15,
        STREAM_CLIENT_CONNECT,
        stream_context_create(['ssl' => ['verify_peer' => false, 'verify_peer_name' => false, 'allow_self_signed' => true]])
    );

    if (!$conexion) {
        error_log("auth-email.php SMTP connect error: $errstr ($errno)");
        return false;
    }

    stream_set_timeout($conexion, 15);

    $leer = function () use ($conexion): string {
        $resp = '';
        while (($linea = fgets($conexion, 1024)) !== false) {
            $resp .= $linea;
            if (strlen($linea) < 4 || $linea[3] === ' ') break;
        }
        return $resp;
    };

    $writeAll = function (string $datos) use ($conexion): void {
        $total = strlen($datos);
        $enviados = 0;
        while ($enviados < $total) {
            $chunk = substr($datos, $enviados, 16384);
            $escrito = @fwrite($conexion, $chunk);
            if ($escrito === false || $escrito === 0) {
                throw new RuntimeException('Error escribiendo datos en socket SMTP');
            }
            $enviados += $escrito;
        }
        @fflush($conexion);
    };

    $cmd = function (?string $linea, int $esperado) use ($writeAll, $leer): void {
        if ($linea !== null) $writeAll($linea . "\r\n");
        $resp = $leer();
        $code = (int) substr($resp, 0, 3);
        if ($code !== $esperado) {
            throw new RuntimeException("SMTP error (esperado $esperado, recibido $code): " . trim($resp));
        }
    };

    try {
        $cmd(null, 220);
        $cmd('EHLO ' . ($_SERVER['HTTP_HOST'] ?? 'localhost'), 250);
        $cmd('AUTH LOGIN', 334);
        $cmd(base64_encode($cfg['usuario']), 334);
        $cmd(base64_encode($cfg['clave']), 235);
        $cmd("MAIL FROM:<$de>", 250);
        $cmd("RCPT TO:<$para>", 250);
        if ($cc && esCorreoEnrutable($cc) && strtolower($cc) !== strtolower($para)) {
            try {
                $cmd("RCPT TO:<$cc>", 250);
            } catch (Throwable $ccErr) {
                error_log('auth-email.php SMTP CC ignorado: ' . $ccErr->getMessage());
                $cc = null;
            }
        } else {
            $cc = null;
        }
        $cmd('DATA', 354);

        $mimeArmado = construirCuerpoMimeCorreo($textoPlano, $html, $adjuntos);
        $dominio = substr(strrchr($de, '@'), 1);

        $cabeceras = [
            'Date: ' . date('r'),
            'From: ' . codificarCabeceraMimeUnaLinea($deNombre) . " <$de>",
            "To: <$para>",
        ];
        if ($cc) {
            $cabeceras[] = "Cc: <$cc>";
        }
        if ($replyTo && esCorreoEnrutable($replyTo)) {
            $cabeceras[] = "Reply-To: <$replyTo>";
        }
        $cabeceras[] = 'Subject: ' . codificarCabeceraMimeUnaLinea($asunto);
        $cabeceras[] = 'Message-ID: <' . bin2hex(random_bytes(12)) . "@$dominio>";
        $cabeceras[] = 'MIME-Version: 1.0';
        $cabeceras[] = 'Content-Type: ' . $mimeArmado['contentType'];
        $cabeceras[] = '';

        $cuerpoMime = implode("\r\n", $cabeceras) . "\r\n" . $mimeArmado['body'] . "\r\n.";

        $cmd($cuerpoMime, 250);
        fwrite($conexion, "QUIT\r\n");
        fclose($conexion);
        return true;
    } catch (Throwable $e) {
        error_log('auth-email.php SMTP exception: ' . $e->getMessage());
        if ($conexion) @fclose($conexion);
        return false;
    }
}

/**
 * Envío nativo mediante el MTA local del servidor (Exim)
 */
function enviarCorreoNativo(string $de, string $deNombre, string $para, string $asunto, string $html, string $textoPlano, ?string $replyTo = null, ?string $cc = null, array $adjuntos = []): bool
{
    $mimeArmado = construirCuerpoMimeCorreo($textoPlano, $html, $adjuntos);
    $cabeceras = [
        'Date: ' . date('r'),
        'From: ' . codificarCabeceraMimeUnaLinea($deNombre) . " <$de>",
        'Reply-To: ' . ($replyTo && esCorreoEnrutable($replyTo) ? $replyTo : $de),
    ];
    if ($cc && esCorreoEnrutable($cc) && strtolower($cc) !== strtolower($para)) {
        $cabeceras[] = 'Cc: ' . $cc;
    }
    $cabeceras[] = 'MIME-Version: 1.0';
    $cabeceras[] = 'Content-Type: ' . $mimeArmado['contentType'];
    $cabeceras[] = 'X-Mailer: AGAE-Solutions-Security/1.0';

    $subjectEncoded = codificarCabeceraMimeUnaLinea($asunto);
    return (bool) @mail($para, $subjectEncoded, $mimeArmado['body'], implode("\r\n", $cabeceras));
}

function enviarCorreoRobusto(?array $cfg, string $de, string $deNombre, string $para, string $asunto, string $html, string $textoPlano, ?string $replyTo = null, ?string $cc = null, array $adjuntos = []): bool
{
    if ($cfg && !empty($cfg['clave']) && $cfg['clave'] !== 'ESCRIBE_AQUI_LA_CLAVE') {
        $okSmtp = enviarCorreoSmtp($cfg, $de, $deNombre, $para, $asunto, $html, $textoPlano, $replyTo, $cc, $adjuntos);
        if ($okSmtp) return true;
    }

    return enviarCorreoNativo($de, $deNombre, $para, $asunto, $html, $textoPlano, $replyTo, $cc, $adjuntos);
}

function registrarAuditoriaCorreo(array $registro): void
{
    $archivo = __DIR__ . '/data-correos-log.php';
    $lineas = [];
    if (is_file($archivo)) {
        $contenido = (string) @file_get_contents($archivo);
        $json = substr($contenido, (int) strpos($contenido, "\n") + 1);
        $lineas = json_decode($json, true) ?: [];
    }
    array_unshift($lineas, $registro);
    if (count($lineas) > 100) {
        $lineas = array_slice($lineas, 0, 100);
    }
    $nuevo = "<?php http_response_code(404); exit; ?>\n" . json_encode($lineas, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    @file_put_contents($archivo, $nuevo);
}

function leerArchivoUsuarios(string $archivo): array
{
    if (!is_file($archivo)) return [];
    $texto = (string) @file_get_contents($archivo);
    if ($texto === '') return [];

    $pos = strpos($texto, '{');
    if ($pos === false) return [];
    $datos = json_decode(substr($texto, $pos), true);
    return is_array($datos['usuarios'] ?? null) ? $datos['usuarios'] : [];
}

function normalizarNitBaseCorreo(string $nitRaw): string
{
    $trim = trim($nitRaw);
    if ($trim === '' || str_contains($trim, '@')) {
        return '';
    }
    $limpio = preg_replace('/^admin\./i', '', $trim) ?? '';
    $sinDv = explode('-', $limpio)[0] ?? $limpio;
    $soloDigitos = preg_replace('/[^0-9]/', '', $sinDv) ?? '';
    return strlen($soloDigitos) > 9 ? substr($soloDigitos, 0, 9) : $soloDigitos;
}

function coincideUsuarioCorreo(array $u, string $identificador): bool
{
    $id = strtolower(trim($identificador));
    if ($id === '') return false;

    $uNom = strtolower(trim((string) ($u['usuario'] ?? '')));
    $uEmail = strtolower(trim((string) ($u['email'] ?? '')));
    $uNitRaw = (string) ($u['nit'] ?? '');
    if ($uNitRaw === '' && str_starts_with($uNom, 'admin.')) {
        $uNitRaw = substr($uNom, 6);
    }
    $uNitBase = normalizarNitBaseCorreo($uNitRaw);
    $uNitFull = preg_replace('/[^0-9]/', '', $uNitRaw) ?? '';

    if ($uNom !== '' && $uNom === $id) return true;
    if ($uEmail !== '' && $uEmail === $id) return true;

    $idNitBase = normalizarNitBaseCorreo($id);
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

function cargarUsuariosAuth(): array
{
    $clientes = leerArchivoUsuarios(__DIR__ . '/data-usuarios-clientes.php');
    $base = leerArchivoUsuarios(__DIR__ . '/usuarios.php');
    return array_merge($clientes, $base);
}

function buscarCuentaCertificada(string $identificador): ?array
{
    $id = strtolower(trim($identificador));
    if (!$id) return null;

    $usuarios = cargarUsuariosAuth();
    foreach ($usuarios as $u) {
        if (coincideUsuarioCorreo($u, $id)) {
            $emailGuardado = trim((string) ($u['email'] ?? ''));
            $emailFinal = filter_var($emailGuardado, FILTER_VALIDATE_EMAIL)
                ? $emailGuardado
                : (filter_var($u['usuario'] ?? '', FILTER_VALIDATE_EMAIL) ? $u['usuario'] : '');
            $nitVal = extraerNitCorreo($u);
            return [
                'usuario' => ($nitVal !== '' && str_starts_with((string) ($u['usuario'] ?? ''), 'admin.')) ? "admin.{$nitVal}" : ($u['usuario'] ?? ''),
                'email' => $emailFinal,
                'nombre' => $u['nombre'] ?? 'Gerente General',
                'empresa' => $u['empresa'] ?? 'Empresa Cliente',
                'cargo' => $u['cargo'] ?? 'Gerente General / Administrador',
                'nit' => $nitVal
            ];
        }
    }

    // SEGURIDAD: antes, si existía una única cuenta sin correo, se le vinculaba el correo que enviara
    // cualquier persona (y recibía el enlace para cambiar la contraseña). Eso se eliminó.
    return null;
}

function extraerNitCorreo(array $u): string
{
    $nit = trim((string) ($u['nit'] ?? ''));
    if ($nit === '') {
        $usr = trim((string) ($u['usuario'] ?? ''));
        if (str_starts_with(strtolower($usr), 'admin.')) {
            $nit = substr($usr, 6);
        } else {
            $nit = $usr;
        }
    }
    return normalizarNitBaseCorreo($nit);
}

function leerConfigAdminCorreo(): array
{
    $ruta = __DIR__ . '/data-superadmin-config.php';
    if (!is_file($ruta)) return [];
    $texto = (string) @file_get_contents($ruta);
    $pos = strpos($texto, '{');
    if ($pos === false) return [];
    $datos = json_decode(substr($texto, $pos), true);
    return is_array($datos) ? $datos : [];
}

function verificarConflictoCorreoEnvio(string $emailRaw, string $nitRaw = '', string $empresaRaw = ''): ?array
{
    $email = strtolower(trim($emailRaw));
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return null;
    }
    $nitBase = normalizarNitBaseCorreo($nitRaw);
    $empresaLimpia = strtolower(trim($empresaRaw));
    $cfgAdmin = leerConfigAdminCorreo();
    $nitsEliminados = is_array($cfgAdmin['cuentasEliminadas'] ?? null) ? $cfgAdmin['cuentasEliminadas'] : [];
    $correosEliminados = is_array($cfgAdmin['correosEliminados'] ?? null) ? $cfgAdmin['correosEliminados'] : [];

    if (isset($correosEliminados[$email])) {
        return null;
    }

    foreach (cargarUsuariosAuth() as $item) {
        $itemEmail = strtolower(trim((string) ($item['email'] ?? '')));
        if ($itemEmail === '' || $itemEmail !== $email) {
            continue;
        }
        $itemNitBase = extraerNitCorreo($item);
        if ($itemNitBase !== '' && isset($nitsEliminados[$itemNitBase])) {
            continue;
        }
        $itemEmpresa = trim((string) ($item['empresa'] ?? 'otra empresa'));
        $itemEmpresaLimpia = strtolower($itemEmpresa);

        if ($nitBase !== '' && $itemNitBase !== '' && $nitBase !== $itemNitBase) {
            return [
                'codigo' => 'CORREO_EN_USO',
                'empresa' => $itemEmpresa,
                'nit' => $itemNitBase,
                'error' => "Correo utilizado por otro usuario: El correo {$email} ya se encuentra registrado para la empresa \"{$itemEmpresa}\" (NIT {$itemNitBase}). No se pueden caracterizar dos empresas con el mismo correo."
            ];
        }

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

/**
 * Guarda o actualiza un usuario de forma unificada en data-usuarios-clientes.php (eliminando duplicados de la misma empresa)
 */
function guardarActualizarUsuarioCliente(
    string $usuario,
    string $email,
    string $nuevaClave = '',
    string $nombre = 'Gerente General',
    string $empresa = 'Empresa Cliente',
    string $cargo = 'Gerente General / Administrador',
    string $nit = ''
): array {
    $rutaClientes = __DIR__ . '/data-usuarios-clientes.php';
    $actuales = leerArchivoUsuarios($rutaClientes);

    $uL = strtolower(trim($usuario));
    $eL = strtolower(trim($email));
    if ($nit === '' && str_starts_with($uL, 'admin.')) {
        $nit = substr($uL, 6);
    }
    $nitBase = normalizarNitBaseCorreo($nit);
    $usuarioCanonico = ($nitBase !== '' && (str_starts_with($uL, 'admin.') || $uL === '' || $uL === $eL))
        ? "admin.{$nitBase}"
        : ($uL ?: ($eL ?: "admin.{$nitBase}"));

    $hashFinal = '';
    if (trim($nuevaClave) !== '') {
        $sal = random_bytes(16);
        $iter = 120000;
        $hash = hash_pbkdf2('sha256', trim($nuevaClave), $sal, $iter, 32, true);
        $hashFinal = 'pbkdf2_sha256$' . $iter . '$' . base64_encode($sal) . '$' . base64_encode($hash);
    }

    $previo = null;
    $filtrados = [];
    foreach ($actuales as $item) {
        $itemNitBase = extraerNitCorreo($item);
        // Misma cuenta = mismo usuario o mismo correo con NIT compatible (antes bastaba el mismo NIT y
        // un usuario adicional de la empresa reemplazaba la cuenta del administrador principal).
        $itemUsuario = strtolower(trim((string) ($item['usuario'] ?? '')));
        $itemEmail = strtolower(trim((string) ($item['email'] ?? '')));
        $nitCompatible = ($nitBase === '' || $itemNitBase === '' || $nitBase === $itemNitBase);
        $esMismaCuenta = $nitCompatible && (
            ($itemUsuario !== '' && $itemUsuario === $usuarioCanonico) ||
            ($eL !== '' && $itemEmail === $eL)
        );
        $esMismoUsuarioSinNit = ($nitBase === '' && $itemNitBase === '' && (
            coincideUsuarioCorreo($item, $usuarioCanonico) ||
            ($eL !== '' && coincideUsuarioCorreo($item, $eL))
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
        $nitBase = normalizarNitBaseCorreo((string) $previo['nit']);
        if (str_starts_with((string) ($previo['usuario'] ?? ''), 'admin.')) {
            $usuarioCanonico = "admin.{$nitBase}";
        }
    }

    $registroFinal = [
        'usuario' => $usuarioCanonico,
        'email' => $eL !== '' ? $eL : (string) ($previo['email'] ?? ''),
        'clave' => $hashFinal !== '' ? $hashFinal : (string) ($previo['clave'] ?? ''),
        'nombre' => ($nombre && $nombre !== 'Usuario') ? $nombre : (string) ($previo['nombre'] ?? 'Gerente General'),
        'empresa' => ($empresa && $empresa !== 'Empresa Cliente') ? $empresa : (string) ($previo['empresa'] ?? 'Empresa Cliente'),
        'cargo' => $cargo ?: (string) ($previo['cargo'] ?? 'Gerente General / Administrador'),
        'nit' => $nitBase !== '' ? $nitBase : (string) ($previo['nit'] ?? ''),
        'rol' => (string) ($previo['rol'] ?? 'cliente'),
        'activo' => isset($previo['activo']) ? (bool) $previo['activo'] : true,
        'motivoBloqueo' => (string) ($previo['motivoBloqueo'] ?? ''),
        'creado' => (string) ($previo['creado'] ?? date('c')),
        'actualizado' => date('c')
    ];

    array_unshift($filtrados, $registroFinal);

    $ip = $_SERVER['REMOTE_ADDR'] ?? 'desconocida';
    $registroIntentos = sys_get_temp_dir() . '/agae360_intentos_' . md5($ip);
    @unlink($registroIntentos);

    $contenidoGuardar = "<?php http_response_code(404); exit; ?>\n" . json_encode(
        ['usuarios' => array_slice($filtrados, 0, 1000)],
        JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
    );
    @file_put_contents($rutaClientes, $contenidoGuardar);

    $rutaAdminCfg = __DIR__ . '/data-superadmin-config.php';
    if (is_file($rutaAdminCfg)) {
        $cfg = leerConfigAdminCorreo();
        if (!empty($cfg)) {
            $mod = false;
            if (!empty($registroFinal['nit']) && isset($cfg['cuentasEliminadas'][$registroFinal['nit']])) {
                unset($cfg['cuentasEliminadas'][$registroFinal['nit']]);
                $mod = true;
            }
            if (!empty($registroFinal['email'])) {
                $em = strtolower(trim((string) $registroFinal['email']));
                if (isset($cfg['correosEliminados'][$em])) {
                    unset($cfg['correosEliminados'][$em]);
                    $mod = true;
                }
                $digitosEm = preg_replace('/[^0-9]/', '', explode('@', $em)[0] ?? '') ?? '';
                if ($digitosEm !== '' && isset($cfg['cuentasEliminadas'][$digitosEm])) {
                    unset($cfg['cuentasEliminadas'][$digitosEm]);
                    $mod = true;
                }
            }
            if ($mod) {
                @file_put_contents(
                    $rutaAdminCfg,
                    "<?php http_response_code(404); exit; ?>\n" . json_encode($cfg, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
                );
            }
        }
    }

    return $registroFinal;
}

// =========================================================================
// ACCIÓN 1: ENVIAR ENLACE DE ACTIVACIÓN Y CREACIÓN DE CONTRASEÑA AL COMPRAR
// =========================================================================
if ($accion === 'enviar_credenciales') {
    $destinatario = strtolower(trim((string) ($entrada['destinatario'] ?? '')));
    $nombre = trim((string) ($entrada['nombre'] ?? 'Gerente General'));
    $usuario = strtolower(trim((string) ($entrada['usuario'] ?? '')));
    $clave = trim((string) ($entrada['clave'] ?? ''));
    $empresa = trim((string) ($entrada['empresa'] ?? 'Empresa Cliente'));
    $cargo = trim((string) ($entrada['cargo'] ?? 'Gerente General / Administrador'));
    $rol = trim((string) ($entrada['rol'] ?? 'Administrador Principal'));
    $nit = normalizarNitBaseCorreo((string) ($entrada['nit'] ?? $usuario));

    if (!$destinatario || !filter_var($destinatario, FILTER_VALIDATE_EMAIL)) {
        responder(422, ['ok' => false, 'error' => 'Correo electrónico de destinatario no válido.']);
    }
    if (!$usuario && !$nit) {
        responder(422, ['ok' => false, 'error' => 'Faltan datos de usuario o NIT.']);
    }

    $conflicto = verificarConflictoCorreoEnvio($destinatario, $nit, $empresa);
    if ($conflicto !== null) {
        responder(409, [
            'ok' => false,
            'codigo' => $conflicto['codigo'],
            'error' => $conflicto['error']
        ]);
    }

    // SEGURIDAD: sin autenticación solo se registran cuentas NUEVAS. Modificar una cuenta existente
    // (otra clave / otro correo) requiere la sesión de esa misma empresa o el Super-Administrador.
    $cuentaExistente = buscarCuentaCertificada($destinatario)
        ?: ($usuario !== '' ? buscarCuentaCertificada($usuario) : null)
        ?: ($nit !== '' ? buscarCuentaCertificada($nit) : null);
    if ($cuentaExistente !== null && !adminPeticionValida()) {
        $sesionEnvio = sesionVerificarToken();
        $nitCuenta = (string) ($cuentaExistente['nit'] ?? '');
        $autorizado = $sesionEnvio !== null && (
            ($nitCuenta !== '' && normalizarNitBaseCorreo((string) ($sesionEnvio['nit'] ?? '')) === $nitCuenta) ||
            ($nitCuenta === '' && strtolower((string) $sesionEnvio['sub']) === strtolower((string) ($cuentaExistente['usuario'] ?? '')))
        );
        if (!$autorizado) {
            responder(409, [
                'ok' => false,
                'codigo' => 'CUENTA_EXISTENTE',
                'error' => 'Esta empresa o usuario ya tiene una cuenta registrada. Inicia sesión o usa "¿Olvidaste tu contraseña?" para recuperar el acceso.'
            ]);
        }
    }

    $registro = guardarActualizarUsuarioCliente($usuario, $destinatario, $clave, $nombre, $empresa, $cargo, $nit);
    $usuarioFinal = $registro['usuario'];
    $tokenEnlace = generarTokenEnlaceClave($registro, 259200); // Válido por 72 horas
    $urlCrearClave = 'https://agaesolutions.com/?establecer_clave=1&token=' . rawurlencode($tokenEnlace);

    $asunto = "🔐 Activa tu Cuenta y Crea tu Contraseña en AGAE Integral 360+ — {$empresa}";

    $textoPlano = "Bienvenido a AGAE SOLUTIONS (Plataforma Integral 360+)\n\n"
        . "Hola {$nombre},\n"
        . "Se ha habilitado tu cuenta corporativa para la empresa {$empresa}.\n\n"
        . "TUS DATOS DE IDENTIFICACIÓN:\n"
        . "- Usuario Asignado: {$usuarioFinal} (también puedes ingresar con tu correo {$destinatario} o NIT {$nit})\n"
        . "- Cargo / Rol: {$cargo} ({$rol})\n\n"
        . "PASO OBLIGATORIO — CREA TU PROPIA CONTRASEÑA SEGURA:\n"
        . "Haz clic en el siguiente enlace seguro para definir tu contraseña personal de acceso:\n"
        . "{$urlCrearClave}\n\n"
        . "Parámetros de seguridad de la contraseña:\n"
        . "- Mínimo 8 caracteres\n"
        . "- Al menos una letra mayúscula (A-Z)\n"
        . "- Alfanumérica (letras y al menos un número 0-9)\n"
        . "- Al menos un carácter especial (*, $, #, !, @, %, &, .)\n\n"
        . "AGAE SOLUTIONS S.A.S. • Soporte HSEQ";

    $html = <<<HTML
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Activa tu Cuenta y Crea tu Contraseña - AGAE SOLUTIONS</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.08); border: 1px solid #e2e8f0;">
          
          <tr>
            <td style="background: linear-gradient(135deg, #04182b 0%, #065f46 100%); padding: 35px 30px; text-align: center;">
              <div style="background-color: rgba(255,255,255,0.15); display: inline-block; padding: 6px 16px; border-radius: 9999px; margin-bottom: 12px; border: 1px solid rgba(255,255,255,0.25);">
                <span style="color: #a7f3d0; font-size: 11px; font-weight: 700; letter-spacing: 0.15em; text-transform: uppercase;">Portal Clientes • Activación de Seguridad</span>
              </div>
              <h1 style="color: #ffffff; font-size: 24px; font-weight: 800; margin: 0; letter-spacing: -0.02em;">AGAE INTEGRAL 360<span style="color: #a3e635;">+</span></h1>
              <p style="color: #cbd5e1; font-size: 13px; margin: 6px 0 0 0;">{$empresa}</p>
            </td>
          </tr>

          <tr>
            <td style="padding: 35px 30px;">
              <p style="font-size: 15px; margin: 0 0 16px 0; color: #334155;">Estimado(a) <strong style="color: #0f172a;">{$nombre}</strong>,</p>
              
              <p style="font-size: 13px; line-height: 1.6; color: #475569; margin: 0 0 22px 0;">
                Tu entorno corporativo en <strong>AGAE Integral 360+</strong> para <strong style="color: #065f46;">{$empresa}</strong> ya está listo. Por tu seguridad, tú mismo defines tu contraseña personal haciendo clic en el botón de abajo:
              </p>

              <!-- Tarjeta de Usuario -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; margin-bottom: 24px; overflow: hidden;">
                <tr>
                  <td style="padding: 18px 20px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="padding: 6px 0; font-size: 12px; color: #475569;">Usuario Corporativo:</td>
                        <td align="right" style="padding: 6px 0; font-family: monospace; font-size: 15px; font-weight: 800; color: #065f46;">{$usuarioFinal}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; border-top: 1px solid #e2e8f0; font-size: 12px; color: #475569;">Correo Registrado:</td>
                        <td align="right" style="padding: 6px 0; border-top: 1px solid #e2e8f0; font-size: 12px; font-weight: 700; color: #0f172a;">{$destinatario}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; border-top: 1px solid #e2e8f0; font-size: 12px; color: #475569;">Cargo / Perfil:</td>
                        <td align="right" style="padding: 6px 0; border-top: 1px solid #e2e8f0; font-size: 12px; font-weight: 600; color: #334155;">{$cargo}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Botón de Llamado a la Acción -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td align="center">
                    <a href="{$urlCrearClave}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #065f46 0%, #047857 100%); color: #ffffff; text-decoration: none; padding: 15px 34px; border-radius: 12px; font-size: 14px; font-weight: 800; box-shadow: 0 4px 12px rgba(6,95,70,0.25);">
                      Crear mi Contraseña e Ingresar &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Requisitos de Contraseña -->
              <div style="background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 10px; padding: 14px 16px; font-size: 12px; line-height: 1.6; color: #064e3b; margin-bottom: 18px;">
                <strong>Parámetros de seguridad para tu contraseña:</strong>
                <ul style="margin: 6px 0 0 0; padding-left: 18px;">
                  <li>Mínimo <strong>8 caracteres</strong></li>
                  <li>Al menos <strong>una letra mayúscula</strong> (A-Z)</li>
                  <li><strong>Alfanumérica</strong>: letras y al menos un número (0-9)</li>
                  <li>Al menos <strong>un carácter especial</strong> (ej. <code>*</code>, <code>$</code>, <code>#</code>, <code>!</code>, <code>@</code>, <code>.</code>)</li>
                </ul>
              </div>

              <p style="font-size: 11px; color: #64748b; word-break: break-all; margin: 0;">
                Si el botón no abre directamente, copia y pega este enlace en tu navegador:<br>
                <a href="{$urlCrearClave}" style="color: #0284c7;">{$urlCrearClave}</a>
              </p>
            </td>
          </tr>

          <tr>
            <td style="background-color: #f8fafc; padding: 20px 30px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 700; color: #0f172a;">AGAE SOLUTIONS S.A.S.</p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8;">soporte@agaesolutions.com • WhatsApp: +57 324 605 2864 • Colombia</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;

    $enviado = enviarCorreoRobusto($smtp, $remitente, $remitenteNombre, $destinatario, $asunto, $html, $textoPlano);

    registrarAuditoriaCorreo([
        'tipo' => 'ENLACE_ACTIVACION_CLAVE',
        'fecha' => date('Y-m-d H:i:s'),
        'destinatario' => $destinatario,
        'nombre' => $nombre,
        'usuario' => $usuarioFinal,
        'empresa' => $empresa,
        'smtpExitoso' => $enviado
    ]);

    responder(200, [
        'ok' => true,
        'enviado' => $enviado,
        'usuario' => $usuarioFinal,
        // El enlace solo se devuelve al Super-Administrador; a cualquier otro solo le llega por correo
        'enlace' => adminPeticionValida() ? $urlCrearClave : null,
        'mensaje' => $enviado
            ? "Enlace de creación de contraseña enviado exitosamente al correo {$destinatario}."
            : "Cuenta registrada. Enlace preparado para {$destinatario}."
    ]);
}

// =========================================================================
// ACCIÓN 2: ENVIAR ENLACE PARA CREAR / RESTABLECER CONTRASEÑA (OLVIDO DE CLAVE)
// =========================================================================
if ($accion === 'recuperar_clave') {
    $destinatario = strtolower(trim((string) ($entrada['destinatario'] ?? $entrada['email'] ?? '')));
    $usuario = strtolower(trim((string) ($entrada['usuario'] ?? $entrada['identificador'] ?? $entrada['nit'] ?? '')));

    if (!$destinatario && !$usuario) {
        responder(422, ['ok' => false, 'error' => 'Por favor indica tu usuario, NIT o correo electrónico.']);
    }

    $cuentaCertificada = buscarCuentaCertificada($destinatario) ?: buscarCuentaCertificada($usuario);

    // SEGURIDAD: ya no se crea una cuenta "al vuelo" con el correo que envíe cualquier persona.
    if (!$cuentaCertificada) {
        responder(404, [
            'ok' => false,
            'noCertificado' => true,
            'error' => 'Correo o usuario no encontrado en la base de datos. Asegúrate de haber completado primero el registro de tu empresa.'
        ]);
    }

    // SEGURIDAD: el enlace SOLO se envía al correo ya registrado en la cuenta (nunca a uno recibido en la petición)
    $destinatarioFinal = !empty($cuentaCertificada['email']) && filter_var($cuentaCertificada['email'], FILTER_VALIDATE_EMAIL)
        ? $cuentaCertificada['email']
        : '';

    if ($destinatarioFinal === '') {
        responder(422, [
            'ok' => false,
            'error' => 'Esta cuenta no tiene un correo electrónico registrado. Comunícate con soporte@agaesolutions.com para recuperar el acceso.'
        ]);
    }

    $nombre = !empty($cuentaCertificada['nombre']) && $cuentaCertificada['nombre'] !== 'Usuario'
        ? $cuentaCertificada['nombre']
        : trim((string) ($entrada['nombre'] ?? 'Gerente General'));
    $empresa = !empty($cuentaCertificada['empresa']) && $cuentaCertificada['empresa'] !== 'Empresa Cliente'
        ? $cuentaCertificada['empresa']
        : trim((string) ($entrada['empresa'] ?? 'Empresa Cliente'));
    $nitFinal = extraerNitCorreo($cuentaCertificada);
    $usuarioFinal = $nitFinal !== '' ? "admin.{$nitFinal}" : (string) ($cuentaCertificada['usuario'] ?: $usuario);

    // Solo lectura: recuperar la clave no modifica la cuenta (antes la re-escribía con los datos recibidos)
    $registro = [
        'usuario' => (string) ($cuentaCertificada['usuario'] ?: $usuarioFinal),
        'email' => $destinatarioFinal,
        'nombre' => (string) $nombre,
        'empresa' => (string) $empresa,
        'cargo' => (string) ($cuentaCertificada['cargo'] ?? 'Gerente General / Administrador'),
        'nit' => $nitFinal
    ];

    $tokenEnlace = generarTokenEnlaceClave($registro, 86400); // Válido por 24 horas
    $urlCrearClave = 'https://agaesolutions.com/?establecer_clave=1&token=' . rawurlencode($tokenEnlace);

    $asunto = "🔑 Enlace para Crear / Restablecer tu Contraseña — AGAE Integral 360+";

    $textoPlano = "Crear o Restablecer Contraseña - AGAE SOLUTIONS\n\n"
        . "Hola {$nombre},\n"
        . "Hemos recibido tu solicitud para crear o restablecer tu contraseña de acceso a AGAE Integral 360+ ({$empresa}).\n\n"
        . "Usuario de acceso: {$registro['usuario']} (o tu correo {$destinatarioFinal})\n\n"
        . "Haz clic en el siguiente enlace seguro para elegir tu propia contraseña:\n"
        . "{$urlCrearClave}\n\n"
        . "Recuerda que tu contraseña debe incluir:\n"
        . "- Mínimo 8 caracteres\n"
        . "- Al menos una letra mayúscula (A-Z)\n"
        . "- Alfanumérica (letras y al menos un número 0-9)\n"
        . "- Al menos un carácter especial (*, $, #, !, @, %, &, .)\n\n"
        . "Si tú no solicitaste este enlace, puedes ignorar este mensaje.";

    $html = <<<HTML
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Crear / Restablecer Contraseña</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 30px 15px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.08); border: 1px solid #e2e8f0;">
          
          <tr style="background: linear-gradient(135deg, #04182b 0%, #0e7c8f 100%);">
            <td style="padding: 35px 30px; text-align: center;">
              <div style="background-color: rgba(255,255,255,0.15); display: inline-block; padding: 6px 16px; border-radius: 9999px; margin-bottom: 12px;">
                <span style="color: #67e8f9; font-size: 11px; font-weight: 700; letter-spacing: 0.15em; text-transform: uppercase;">Seguridad de la Cuenta</span>
              </div>
              <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 0;">Crear / Restablecer tu Contraseña</h1>
              <p style="color: #cbd5e1; font-size: 13px; margin: 6px 0 0 0;">{$empresa}</p>
            </td>
          </tr>

          <tr>
            <td style="padding: 35px 30px;">
              <p style="font-size: 15px; margin: 0 0 16px 0; color: #334155;">Hola <strong style="color: #0f172a;">{$nombre}</strong>,</p>
              
              <p style="font-size: 13px; line-height: 1.6; color: #475569; margin: 0 0 20px 0;">
                Has solicitado configurar o restablecer tu contraseña para ingresar a <strong>AGAE Integral 360+</strong>. Haz clic en el siguiente botón para elegir tú mismo tu nueva contraseña segura:
              </p>

              <!-- Tarjeta de Usuario -->
              <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 16px 20px; margin-bottom: 24px; text-align: center;">
                <span style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #166534; display: block; margin-bottom: 4px;">Tu Usuario Corporativo</span>
                <span style="font-family: monospace; font-size: 18px; font-weight: 800; color: #047857; display: block;">
                  {$registro['usuario']}
                </span>
                <span style="display: block; font-size: 11px; color: #64748b; margin-top: 4px;">También puedes iniciar sesión con tu correo <strong>{$destinatarioFinal}</strong></span>
              </div>

              <!-- Botón Enlace -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td align="center">
                    <a href="{$urlCrearClave}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #0f3b5f 0%, #0e7c8f 100%); color: #ffffff; text-decoration: none; padding: 15px 34px; border-radius: 12px; font-size: 14px; font-weight: 800; box-shadow: 0 4px 12px rgba(14,124,143,0.25);">
                      Elegir mi Nueva Contraseña Ahora &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Parámetros -->
              <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; font-size: 12px; line-height: 1.6; color: #334155; margin-bottom: 18px;">
                <strong>Parámetros requeridos al crear tu contraseña:</strong>
                <ul style="margin: 6px 0 0 0; padding-left: 18px;">
                  <li>Mínimo <strong>8 caracteres</strong></li>
                  <li>Al menos <strong>una letra mayúscula</strong> (A-Z)</li>
                  <li><strong>Alfanumérica</strong>: letras y al menos un número (0-9)</li>
                  <li>Al menos <strong>un carácter especial</strong> (ej. <code>*</code>, <code>$</code>, <code>#</code>, <code>!</code>, <code>@</code>, <code>.</code>)</li>
                </ul>
              </div>

              <p style="font-size: 11px; color: #64748b; word-break: break-all; margin: 0;">
                Si el botón no abre directamente, copia y pega este enlace en tu navegador:<br>
                <a href="{$urlCrearClave}" style="color: #0284c7;">{$urlCrearClave}</a>
              </p>
            </td>
          </tr>

          <tr>
            <td style="background-color: #f8fafc; padding: 20px 30px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; font-size: 11px; color: #94a3b8;">AGAE SOLUTIONS S.A.S. • Notificación automática de seguridad</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;

    $enviado = enviarCorreoRobusto($smtp, $remitente, $remitenteNombre, $destinatarioFinal, $asunto, $html, $textoPlano);

    registrarAuditoriaCorreo([
        'tipo' => 'ENLACE_RECUPERACION_CLAVE',
        'fecha' => date('Y-m-d H:i:s'),
        'destinatario' => $destinatarioFinal,
        'usuario' => $registro['usuario'],
        'smtpExitoso' => $enviado
    ]);

    if (!$enviado) {
        responder(500, [
            'ok' => false,
            'enviado' => false,
            'destinatario' => $destinatarioFinal,
            'error' => "No fue posible despachar el correo electrónico a {$destinatarioFinal} en este momento. Por favor verifica tu bandeja o contacta a soporte@agaesolutions.com."
        ]);
    }

    responder(200, [
        'ok' => true,
        'enviado' => true,
        'destinatario' => $destinatarioFinal,
        'usuario' => $registro['usuario'],
        'empresa' => $registro['empresa'],
        // El enlace solo se devuelve al Super-Administrador; a cualquier otro solo le llega por correo
        'enlace' => adminPeticionValida() ? $urlCrearClave : null,
        'mensaje' => "Enlace seguro para crear tu contraseña enviado al correo {$destinatarioFinal}."
    ]);
}

// =========================================================================
// ACCIÓN 3: CONFIRMACIÓN DE CAMBIO EXITOSO DE CONTRASEÑA
// =========================================================================
if ($accion === 'confirmar_cambio') {
    // SEGURIDAD: antes se enviaba a cualquier correo y con nombre/usuario sin escapar (servía para enviar
    // correos falsos desde el dominio de AGAE). Ahora solo se avisa al correo REGISTRADO de la cuenta.
    $cuentaAviso = buscarCuentaCertificada(trim((string) ($entrada['usuario'] ?? '')));
    if ($cuentaAviso === null || !filter_var($cuentaAviso['email'] ?? '', FILTER_VALIDATE_EMAIL)) {
        responder(200, ['ok' => true, 'enviado' => false]);
    }
    $destinatario = strtolower(trim((string) $cuentaAviso['email']));
    $nombre = htmlspecialchars((string) ($cuentaAviso['nombre'] ?? 'Usuario'), ENT_QUOTES, 'UTF-8');
    $usuario = htmlspecialchars((string) ($cuentaAviso['usuario'] ?? ''), ENT_QUOTES, 'UTF-8');

    $asunto = "🔒 Tu Contraseña ha sido Configurada — AGAE Integral 360+";

    $textoPlano = "Confirmación de Contraseña - AGAE SOLUTIONS\n\n"
        . "Hola {$nombre},\n"
        . "Te confirmamos que la contraseña para tu cuenta {$usuario} en AGAE Integral 360+ ha sido configurada exitosamente el " . date('d/m/Y H:i') . ".\n\n"
        . "AGAE SOLUTIONS S.A.S.";

    $fechaHora = date('Y-m-d H:i:s');
    $html = <<<HTML
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Contraseña Configurada</title></head>
<body style="font-family: sans-serif; background-color: #f1f5f9; padding: 20px; color: #1e293b;">
  <div style="max-width: 500px; margin: 0 auto; background: #fff; border-radius: 12px; padding: 30px; border: 1px solid #e2e8f0;">
    <h2 style="color: #065f46; margin-top: 0;">Contraseña Configurada con Éxito</h2>
    <p>Hola <strong>{$nombre}</strong>,</p>
    <p>Te confirmamos que la contraseña de tu cuenta <strong>{$usuario}</strong> en AGAE Integral 360+ ha sido guardada correctamente.</p>
    <p style="background: #f8fafc; padding: 12px; border-radius: 8px; font-size: 12px; color: #64748b;">Fecha y Hora: <strong>{$fechaHora}</strong></p>
    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
    <p style="font-size: 11px; color: #94a3b8; text-align: center;">AGAE SOLUTIONS S.A.S. • Seguridad de la Información</p>
  </div>
</body>
</html>
HTML;

    $enviado = enviarCorreoRobusto($smtp, $remitente, $remitenteNombre, $destinatario, $asunto, $html, $textoPlano);

    responder(200, ['ok' => true, 'enviado' => $enviado]);
}

function generarPdfTicketSstFallback(array $datos): string
{
    $limpiarTextoPdf = function (string $txt): string {
        $win = @iconv('UTF-8', 'Windows-1252//TRANSLIT//IGNORE', $txt);
        if ($win === false) {
            $win = preg_replace('/[^\x20-\x7E]/', '', $txt) ?? '';
        }
        return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $win);
    };

    $lineas = [
        'SISTEMA DE GESTION DE SEGURIDAD Y SALUD EN EL TRABAJO (SG-SST)',
        'TICKET OFICIAL DE REQUISICION Y ESPECIFICACIONES TECNICAS SST (ESTANDAR 2.6.1)',
        '--------------------------------------------------------------------------------',
        'Empresa: ' . ($datos['empresa'] ?? 'Organizacion') . (!empty($datos['nit']) ? ' - NIT: ' . $datos['nit'] : ''),
        'Consecutivo Ticket: ' . ($datos['consecutivo'] ?? 'REQ-SST-001'),
        'Fecha de Solicitud: ' . ($datos['fecha'] ?? date('Y-m-d')) . ' | Prioridad: ' . ($datos['prioridad'] ?? 'MEDIA'),
        'Area Solicitante: ' . ($datos['area'] ?? 'General'),
        'Solicitado por: ' . ($datos['solicitante'] ?? 'Solicitante'),
        'Responsable SG-SST: ' . ($datos['responsableSst'] ?? 'Lider SST'),
        '--------------------------------------------------------------------------------',
        'ELEMENTO / EQUIPO / SERVICIO REQUERIDO:',
        '  ' . ($datos['titulo'] ?? '') . ' (Categoria: ' . ($datos['categoria'] ?? 'EPP') . ' | Cantidad: ' . ($datos['cantidad'] ?? '1') . ')',
        '',
        'JUSTIFICACION SST:',
        '  ' . substr(preg_replace('/\s+/', ' ', (string) ($datos['justificacion'] ?? '')), 0, 110),
        '',
        'ESPECIFICACIONES TECNICAS DE SST OBLIGATORIAS:',
    ];

    $specs = is_array($datos['especificaciones'] ?? null) ? $datos['especificaciones'] : [];
    foreach (array_slice($specs, 0, 8) as $sp) {
        $lineas[] = '  * ' . substr(trim((string) $sp), 0, 95);
    }

    $lineas[] = '--------------------------------------------------------------------------------';
    $lineas[] = 'Destinatario Compras: ' . ($datos['paraNombre'] ?? '') . ' <' . ($datos['paraEmail'] ?? '') . '>';
    $lineas[] = 'Trazabilidad SG-SST: ' . ($datos['trazabilidadNombre'] ?? '') . ' <' . ($datos['trazabilidadEmail'] ?? '') . '>';
    $lineas[] = 'Fecha y hora de emision: ' . ($datos['fechaHoraEnvio'] ?? date('Y-m-d H:i:s'));

    $contenidoStream = "BT\n/F1 10 Tf\n45 770 Td\n14 TL\n";
    foreach ($lineas as $idx => $l) {
        $esc = $limpiarTextoPdf($l);
        if ($idx === 0) {
            $contenidoStream .= "($esc) Tj\n";
        } else {
            $contenidoStream .= "T* ($esc) Tj\n";
        }
    }
    $contenidoStream .= "ET";

    $objs = [];
    $objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
    $objs[2] = "<< /Type /Pages /Kids [3 0 R] /Count 1 >>";
    $objs[3] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>";
    $objs[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
    $objs[5] = "<< /Length " . strlen($contenidoStream) . " >>\nstream\n" . $contenidoStream . "\nendstream";

    $pdf = "%PDF-1.4\n";
    $offsets = [];
    foreach ($objs as $i => $body) {
        $offsets[$i] = strlen($pdf);
        $pdf .= "$i 0 obj\n$body\nendobj\n";
    }
    $xrefOffset = strlen($pdf);
    $pdf .= "xref\n0 " . (count($objs) + 1) . "\n0000000000 65535 f \n";
    foreach ($offsets as $off) {
        $pdf .= sprintf("%010d 00000 n \n", $off);
    }
    $pdf .= "trailer\n<< /Size " . (count($objs) + 1) . " /Root 1 0 R >>\nstartxref\n$xrefOffset\n%%EOF";

    return base64_encode($pdf);
}

// =========================================================================
// ACCIÓN 4: ENVIAR TICKET DE REQUISICIÓN SST A COMPRAS CON PDF ADJUNTO
// =========================================================================
if ($accion === 'enviar_ticket_compras') {
    // Envía correos a terceros desde el dominio de AGAE: solo con sesión de una empresa o Super-Admin
    if (sesionVerificarToken() === null && !adminPeticionValida()) {
        responder(401, ['ok' => false, 'sesionExpirada' => true, 'error' => 'Sesión no válida o expirada. Inicia sesión nuevamente.']);
    }
    @set_time_limit(60);
    try {
    $paraEmail = strtolower(trim((string) ($entrada['paraEmail'] ?? '')));
    $paraNombre = trim((string) ($entrada['paraNombre'] ?? 'Área de Compras y Adquisiciones'));
    $trazabilidadEmailInput = strtolower(trim((string) ($entrada['trazabilidadEmail'] ?? '')));
    $trazabilidadNombre = trim((string) ($entrada['trazabilidadNombre'] ?? 'Responsable del Sistema SG-SST'));
    $copiaSolicitanteEmail = strtolower(trim((string) ($entrada['copiaSolicitanteEmail'] ?? '')));
    $asuntoInput = trim((string) ($entrada['asunto'] ?? ''));
    $mensajeInput = trim((string) ($entrada['mensaje'] ?? ''));
    $empresa = trim((string) ($entrada['empresa'] ?? 'Organización'));
    $nit = trim((string) ($entrada['nit'] ?? ''));
    $ticket = is_array($entrada['ticket'] ?? null) ? $entrada['ticket'] : [];
    $pdfBase64Input = trim((string) ($entrada['pdfBase64'] ?? ''));
    $pdfNombreInput = trim((string) ($entrada['pdfNombre'] ?? ''));

    if (!$paraEmail || !filter_var($paraEmail, FILTER_VALIDATE_EMAIL)) {
        responder(422, ['ok' => false, 'error' => 'Por favor ingresa un correo electrónico válido al que deseas enviar el Ticket.']);
    }

    $trazabilidadEmail = esCorreoEnrutable($trazabilidadEmailInput) ? $trazabilidadEmailInput : $paraEmail;

    $consecutivo = htmlspecialchars((string) ($ticket['consecutivo'] ?? 'REQ-SST'), ENT_QUOTES, 'UTF-8');
    $fechaSol = htmlspecialchars((string) ($ticket['fecha'] ?? date('Y-m-d')), ENT_QUOTES, 'UTF-8');
    $areaSol = htmlspecialchars((string) ($ticket['area'] ?? 'General'), ENT_QUOTES, 'UTF-8');
    $solicitante = htmlspecialchars((string) ($ticket['solicitante'] ?? 'Solicitante'), ENT_QUOTES, 'UTF-8');
    $tituloReq = htmlspecialchars((string) ($ticket['titulo'] ?? 'Adquisición con criterios SST'), ENT_QUOTES, 'UTF-8');
    $categoria = htmlspecialchars((string) ($ticket['categoria'] ?? 'EPP'), ENT_QUOTES, 'UTF-8');
    $cantidad = htmlspecialchars((string) ($ticket['cantidad'] ?? '1 unidad'), ENT_QUOTES, 'UTF-8');
    $prioridad = htmlspecialchars((string) ($ticket['prioridad'] ?? 'MEDIA'), ENT_QUOTES, 'UTF-8');
    $justificacion = nl2br(htmlspecialchars((string) ($ticket['justificacion'] ?? ''), ENT_QUOTES, 'UTF-8'));
    $responsableSst = htmlspecialchars((string) ($ticket['responsableSst'] ?? $trazabilidadNombre), ENT_QUOTES, 'UTF-8');
    $empresaEsc = htmlspecialchars($empresa, ENT_QUOTES, 'UTF-8');
    $nitEsc = htmlspecialchars($nit, ENT_QUOTES, 'UTF-8');
    $paraNombreEsc = htmlspecialchars($paraNombre, ENT_QUOTES, 'UTF-8');
    $trazabilidadNombreEsc = htmlspecialchars($trazabilidadNombre, ENT_QUOTES, 'UTF-8');
    $mensajeHtml = nl2br(htmlspecialchars($mensajeInput, ENT_QUOTES, 'UTF-8'));

    $specsArr = is_array($ticket['especificaciones'] ?? null) ? $ticket['especificaciones'] : [];
    $specsLiHtml = '';
    foreach ($specsArr as $sp) {
        $spClean = trim((string) $sp);
        if ($spClean !== '') {
            $specsLiHtml .= '<li style="margin-bottom: 5px;">' . htmlspecialchars($spClean, ENT_QUOTES, 'UTF-8') . '</li>';
        }
    }
    if ($specsLiHtml === '') {
        $specsLiHtml = '<li>Cumplir especificaciones técnicas de seguridad y salud en el trabajo aplicables.</li>';
    }

    $fechaHoraEnvio = date('Y-m-d H:i:s');
    $asuntoFinal = $asuntoInput !== '' ? $asuntoInput : "[Ticket SST {$consecutivo}] Solicitud de Adquisición SST: " . ($ticket['titulo'] ?? '');

    // Preparar el archivo PDF adjunto del Ticket
    if (str_contains($pdfBase64Input, ',')) {
        $partesB64 = explode(',', $pdfBase64Input, 2);
        $pdfBase64Input = $partesB64[1] ?? '';
    }
    $pdfBase64Final = $pdfBase64Input !== ''
        ? $pdfBase64Input
        : generarPdfTicketSstFallback([
            'empresa' => $empresa,
            'nit' => $nit,
            'consecutivo' => $ticket['consecutivo'] ?? 'REQ-SST',
            'fecha' => $ticket['fecha'] ?? date('Y-m-d'),
            'prioridad' => $ticket['prioridad'] ?? 'MEDIA',
            'area' => $ticket['area'] ?? 'General',
            'solicitante' => $ticket['solicitante'] ?? 'Solicitante',
            'responsableSst' => $ticket['responsableSst'] ?? $trazabilidadNombre,
            'titulo' => $ticket['titulo'] ?? '',
            'categoria' => $ticket['categoria'] ?? 'EPP',
            'cantidad' => $ticket['cantidad'] ?? '1 unidad',
            'justificacion' => $ticket['justificacion'] ?? '',
            'especificaciones' => $specsArr,
            'paraNombre' => $paraNombre,
            'paraEmail' => $paraEmail,
            'trazabilidadNombre' => $trazabilidadNombre,
            'trazabilidadEmail' => $trazabilidadEmail,
            'fechaHoraEnvio' => $fechaHoraEnvio
        ]);

    $codigoLimpio = preg_replace('/[^a-zA-Z0-9_-]/', '_', (string) ($ticket['consecutivo'] ?? 'REQ-SST')) ?: 'REQ-SST';
    $nombreArchivoPdf = $pdfNombreInput !== '' ? $pdfNombreInput : "Ticket_{$codigoLimpio}.pdf";
    $adjuntosPdf = [
        [
            'nombre' => $nombreArchivoPdf,
            'tipo' => 'application/pdf',
            'contenidoBase64' => $pdfBase64Final
        ]
    ];

    $textoPlano = "TICKET OFICIAL DE REQUISICIÓN CON CRITERIOS SST ({$consecutivo})\n"
        . "Adjunto en este correo encontrarás el documento oficial en formato PDF ({$nombreArchivoPdf}).\n"
        . "Empresa: {$empresa}" . ($nit !== '' ? " (NIT: {$nit})" : "") . "\n"
        . "Destinatario: {$paraNombre} <{$paraEmail}>\n"
        . "Responsable del Sistema / Trazabilidad SST: {$trazabilidadNombre} <{$trazabilidadEmail}>\n"
        . "Fecha y hora de envío: {$fechaHoraEnvio}\n"
        . "------------------------------------------------------------\n\n"
        . $mensajeInput . "\n\n"
        . "------------------------------------------------------------\n"
        . "Trazabilidad generada por AGAE Integral 360+ (Decreto 1072 de 2015 Art. 2.2.4.6.27 / Estándar 2.6.1)";

    $construirHtmlTicket = function (bool $esCopiaTrazabilidad) use (
        $consecutivo,
        $nombreArchivoPdf,
        $empresaEsc,
        $nitEsc,
        $paraNombreEsc,
        $paraEmail,
        $trazabilidadNombreEsc,
        $trazabilidadEmail,
        $fechaHoraEnvio,
        $fechaSol,
        $areaSol,
        $solicitante,
        $tituloReq,
        $categoria,
        $cantidad,
        $prioridad,
        $justificacion,
        $specsLiHtml,
        $responsableSst,
        $mensajeHtml
    ): string {
        $bannerTrazabilidad = $esCopiaTrazabilidad
            ? "<div style=\"background-color:#eef2ff;border:1px solid #c7d2fe;border-radius:10px;padding:12px 16px;margin-bottom:18px;font-size:12px;color:#312e81;\">
                 <strong>📌 Copia Oficial de Trazabilidad para el Responsable del Sistema (Incluye PDF adjunto: {$nombreArchivoPdf}):</strong><br/>
                 Este correo certifica que el Ticket <strong>{$consecutivo}</strong> fue enviado exitosamente a <strong>{$paraNombreEsc} ({$paraEmail})</strong> el <strong>{$fechaHoraEnvio}</strong>.
               </div>"
            : "<div style=\"background-color:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:12px 16px;margin-bottom:18px;font-size:12px;color:#115e59;\">
                 <strong>📎 Documento PDF Adjunto ({$nombreArchivoPdf}):</strong> Este correo incluye adjunto el Ticket Oficial en PDF.<br/>
                 <strong>📋 Remitido por el Sistema de Gestión SG-SST:</strong> {$trazabilidadNombreEsc} (<a href=\"mailto:{$trazabilidadEmail}\" style=\"color:#0f766e;font-weight:700;\">{$trazabilidadEmail}</a>).
               </div>";

        $nitTexto = $nitEsc !== '' ? " • NIT: {$nitEsc}" : '';

        return <<<HTML
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Ticket Requisición SST {$consecutivo}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:640px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #cbd5e1;box-shadow:0 4px 14px rgba(15,23,42,0.06);">
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#0f766e 100%);padding:24px 28px;color:#ffffff;">
              <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#5eead4;margin-bottom:4px;">
                Sistema de Gestión SG-SST • Decreto 1072/2015 Art. 2.2.4.6.27 (Estándar 2.6.1)
              </div>
              <h1 style="margin:0;font-size:20px;font-weight:900;color:#ffffff;">
                Ticket de Requisición con Criterios SST: {$consecutivo}
              </h1>
              <div style="margin-top:6px;font-size:12px;color:#cbd5e1;font-weight:600;">
                {$empresaEsc}{$nitTexto}
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 28px;">
              {$bannerTrazabilidad}

              <!-- Tabla Resumen del Ticket -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:18px;font-size:12px;">
                <tr style="background-color:#f8fafc;">
                  <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;width:50%;">
                    <span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;display:block;">Consecutivo Ticket</span>
                    <strong style="color:#0f172a;font-size:13px;">{$consecutivo}</strong>
                  </td>
                  <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;width:50%;">
                    <span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;display:block;">Fecha Solicitud / Prioridad</span>
                    <strong style="color:#0f172a;">{$fechaSol} • Prioridad: {$prioridad}</strong>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;">
                    <span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;display:block;">Área Solicitante</span>
                    <strong style="color:#0f172a;">{$areaSol}</strong>
                  </td>
                  <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;">
                    <span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;display:block;">Solicitado por</span>
                    <strong style="color:#0f172a;">{$solicitante}</strong>
                  </td>
                </tr>
                <tr style="background-color:#f8fafc;">
                  <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;">
                    <span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;display:block;">Elemento / Equipo / Servicio</span>
                    <strong style="color:#0f766e;font-size:13px;">{$tituloReq}</strong>
                  </td>
                  <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;">
                    <span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;display:block;">Categoría / Cantidad</span>
                    <strong style="color:#0f172a;">{$categoria} • {$cantidad}</strong>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:10px 14px;">
                    <span style="color:#64748b;font-size:10px;font-weight:700;text-transform:uppercase;display:block;">Justificación SST</span>
                    <div style="color:#334155;margin-top:2px;line-height:1.45;">{$justificacion}</div>
                  </td>
                </tr>
              </table>

              <!-- Especificaciones Técnicas SST Obligatorias -->
              <div style="background-color:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:14px 16px;margin-bottom:18px;">
                <div style="font-size:11px;font-weight:800;color:#0f766e;text-transform:uppercase;margin-bottom:6px;">
                  Especificaciones Técnicas de SST Obligatorias para la Compra
                </div>
                <ul style="margin:0;padding-left:18px;font-size:12px;color:#1e293b;line-height:1.5;">
                  {$specsLiHtml}
                </ul>
              </div>

              <!-- Mensaje detallado -->
              <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;margin-bottom:18px;font-size:12px;color:#334155;line-height:1.55;">
                <div style="font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;margin-bottom:6px;">
                  Nota / Instrucciones de Envío
                </div>
                {$mensajeHtml}
              </div>

              <!-- Cuadro de Trazabilidad de Correo -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;font-size:11px;">
                <tr>
                  <td style="padding:10px 14px;">
                    <strong>Trazabilidad Documental SG-SST:</strong><br/>
                    • <strong>Archivo PDF adjunto:</strong> {$nombreArchivoPdf}<br/>
                    • <strong>Enviado a:</strong> {$paraNombreEsc} ({$paraEmail})<br/>
                    • <strong>Responsable del Sistema (Trazabilidad):</strong> {$trazabilidadNombreEsc} ({$trazabilidadEmail})<br/>
                    • <strong>Validado SST por:</strong> {$responsableSst}<br/>
                    • <strong>Fecha y hora de registro:</strong> {$fechaHoraEnvio}
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="background-color:#f8fafc;padding:14px 24px;text-align:center;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;">
              {$empresaEsc} • Gestión de Compras y Adquisiciones SST • AGAE Integral 360+
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
    };

    $remitenteEmpresa = "AGAE SOLUTIONS - SG-SST";

    // 1. Enviar al destinatario principal con copia (CC) al Responsable SST en una sola transacción rápida (como recuperar_clave)
    $htmlDestinatario = $construirHtmlTicket(false);
    $ccPrincipal = (
        esCorreoEnrutable($trazabilidadEmailInput) &&
        strtolower($trazabilidadEmailInput) !== strtolower($paraEmail)
    ) ? $trazabilidadEmailInput : null;

    $conAdjunto = true;
    $enviadoDestinatario = enviarCorreoRobusto(
        $smtp,
        $remitente,
        $remitenteEmpresa,
        $paraEmail,
        $asuntoFinal,
        $htmlDestinatario,
        $textoPlano,
        esCorreoEnrutable($trazabilidadEmail) ? $trazabilidadEmail : null,
        $ccPrincipal,
        $adjuntosPdf
    );

    // Si falló con el PDF completo del cliente (por tamaño), reintentar con el PDF ligero del servidor
    if (!$enviadoDestinatario) {
        $pdfLigero = generarPdfTicketSstFallback([
            'empresa' => $empresa,
            'nit' => $nit,
            'consecutivo' => $ticket['consecutivo'] ?? 'REQ-SST',
            'fecha' => $ticket['fecha'] ?? date('Y-m-d'),
            'prioridad' => $ticket['prioridad'] ?? 'MEDIA',
            'area' => $ticket['area'] ?? 'General',
            'solicitante' => $ticket['solicitante'] ?? 'Solicitante',
            'responsableSst' => $ticket['responsableSst'] ?? $trazabilidadNombre,
            'titulo' => $ticket['titulo'] ?? '',
            'categoria' => $ticket['categoria'] ?? 'EPP',
            'cantidad' => $ticket['cantidad'] ?? '1 unidad',
            'justificacion' => $ticket['justificacion'] ?? '',
            'especificaciones' => $specsArr,
            'paraNombre' => $paraNombre,
            'paraEmail' => $paraEmail,
            'trazabilidadNombre' => $trazabilidadNombre,
            'trazabilidadEmail' => $trazabilidadEmail,
            'fechaHoraEnvio' => $fechaHoraEnvio
        ]);
        $adjuntosLigero = [
            [
                'nombre' => $nombreArchivoPdf,
                'tipo' => 'application/pdf',
                'contenidoBase64' => $pdfLigero
            ]
        ];
        $enviadoDestinatario = enviarCorreoRobusto(
            $smtp,
            $remitente,
            $remitenteEmpresa,
            $paraEmail,
            $asuntoFinal,
            $htmlDestinatario,
            $textoPlano,
            esCorreoEnrutable($trazabilidadEmail) ? $trazabilidadEmail : null,
            $ccPrincipal,
            $adjuntosLigero
        );
        if ($enviadoDestinatario) {
            $adjuntosPdf = $adjuntosLigero;
        }
    }

    if (!$enviadoDestinatario) {
        $conAdjunto = false;
        $enviadoDestinatario = enviarCorreoRobusto(
            $smtp,
            $remitente,
            $remitenteEmpresa,
            $paraEmail,
            $asuntoFinal,
            $htmlDestinatario,
            $textoPlano,
            esCorreoEnrutable($trazabilidadEmail) ? $trazabilidadEmail : null,
            $ccPrincipal,
            []
        );
    }

    $enviadoTrazabilidad = $ccPrincipal ? $enviadoDestinatario : true;

    // 2. Copia adicional al Solicitante (si es diferente al destinatario y a trazabilidad)
    $enviadoSolicitante = false;
    if (
        $enviadoDestinatario &&
        esCorreoEnrutable($copiaSolicitanteEmail) &&
        strtolower($copiaSolicitanteEmail) !== strtolower($paraEmail) &&
        strtolower($copiaSolicitanteEmail) !== strtolower($trazabilidadEmailInput)
    ) {
        $enviadoSolicitante = enviarCorreoRobusto(
            $smtp,
            $remitente,
            $remitenteEmpresa,
            $copiaSolicitanteEmail,
            "[Copia Solicitante] " . $asuntoFinal,
            $htmlDestinatario,
            $textoPlano,
            esCorreoEnrutable($trazabilidadEmail) ? $trazabilidadEmail : null,
            null,
            $conAdjunto ? $adjuntosPdf : []
        );
    }

    registrarAuditoriaCorreo([
        'tipo' => 'TICKET_COMPRAS_SST',
        'fecha' => $fechaHoraEnvio,
        'consecutivo' => $ticket['consecutivo'] ?? '',
        'archivoPdf' => $nombreArchivoPdf,
        'empresa' => $empresa,
        'nit' => $nit,
        'destinatario' => $paraEmail,
        'destinatarioNombre' => $paraNombre,
        'trazabilidadEmail' => $trazabilidadEmail,
        'trazabilidadNombre' => $trazabilidadNombre,
        'copiaSolicitanteEmail' => $copiaSolicitanteEmail,
        'smtpDestinatario' => $enviadoDestinatario,
        'smtpTrazabilidad' => $enviadoTrazabilidad
    ]);

    if (!$enviadoDestinatario) {
        responder(500, [
            'ok' => false,
            'enviado' => false,
            'error' => "No fue posible despachar el correo a {$paraEmail} desde el servidor en este momento."
        ]);
    }

    responder(200, [
        'ok' => true,
        'enviado' => true,
        'enviadoDestinatario' => $enviadoDestinatario,
        'enviadoTrazabilidad' => $enviadoTrazabilidad,
        'enviadoSolicitante' => $enviadoSolicitante,
        'archivoAdjunto' => $nombreArchivoPdf,
        'conAdjuntoPdf' => $conAdjunto,
        'fechaEnvio' => $fechaHoraEnvio,
        'mensaje' => "Ticket {$consecutivo} enviado exitosamente a {$paraEmail}" . ($conAdjunto ? " con PDF adjunto ({$nombreArchivoPdf})." : ".")
    ]);
    } catch (Throwable $e) {
        error_log('auth-email.php enviar_ticket_compras exception: ' . $e->getMessage());
        responder(500, [
            'ok' => false,
            'enviado' => false,
            'error' => 'Error interno del servidor de correo: ' . $e->getMessage()
        ]);
    }
}

// =========================================================================
// ACCIÓN 5: NOTIFICAR REUNIÓN PROGRAMADA DEL COPASST A ASISTENTES
// =========================================================================
if ($accion === 'notificar_reunion_copasst') {
    // Envía correos a terceros desde el dominio de AGAE: solo con sesión de una empresa o Super-Admin
    if (sesionVerificarToken() === null && !adminPeticionValida()) {
        responder(401, ['ok' => false, 'sesionExpirada' => true, 'error' => 'Sesión no válida o expirada. Inicia sesión nuevamente.']);
    }
    try {
        $empresa = trim((string) ($entrada['companyName'] ?? 'AGAE Solutions'));
        $fecha = trim((string) ($entrada['date'] ?? ''));
        $hora = trim((string) ($entrada['time'] ?? ''));
        $modalidadRaw = strtoupper(trim((string) ($entrada['modality'] ?? 'PRESENCIAL')));
        $lugarOEnlace = trim((string) ($entrada['locationOrLink'] ?? ''));
        $recipients = is_array($entrada['recipients'] ?? null) ? $entrada['recipients'] : [];

        if ($fecha === '' || empty($recipients)) {
            responder(422, [
                'ok' => false,
                'error' => 'Faltan la fecha de la reunión o los destinatarios.'
            ]);
        }

        $modalidadLabel = 'PRESENCIAL';
        if ($modalidadRaw === 'VIRTUAL') {
            $modalidadLabel = 'VIRTUAL';
        } elseif ($modalidadRaw === 'HIBRIDA') {
            $modalidadLabel = 'HÍBRIDA (Presencial / Virtual)';
        }

        $horaTexto = $hora !== '' ? $hora : 'Por confirmar';
        $ubicacionValor = $lugarOEnlace !== '' ? $lugarOEnlace : 'Por definir';

        $lineaUbicacionTexto = '';
        $lineaUbicacionHtml = '';
        if ($modalidadRaw === 'VIRTUAL') {
            $lineaUbicacionTexto = "🔗 Enlace de conexión: {$ubicacionValor}";
            $hrefHtml = preg_match('/^https?:\/\//i', $ubicacionValor)
                ? '<a href="' . htmlspecialchars($ubicacionValor, ENT_QUOTES, 'UTF-8') . '" style="color:#0f766e;text-decoration:underline;">' . htmlspecialchars($ubicacionValor, ENT_QUOTES, 'UTF-8') . '</a>'
                : htmlspecialchars($ubicacionValor, ENT_QUOTES, 'UTF-8');
            $lineaUbicacionHtml = '<p style="margin:6px 0;font-size:14px;color:#1e293b;">🔗 <strong>Enlace de conexión:</strong> ' . $hrefHtml . '</p>';
        } elseif ($modalidadRaw === 'HIBRIDA') {
            $lineaUbicacionTexto = "📌 Lugar / 🔗 Enlace de conexión: {$ubicacionValor}";
            $lineaUbicacionHtml = '<p style="margin:6px 0;font-size:14px;color:#1e293b;">📌 <strong>Lugar / 🔗 Enlace de conexión:</strong> ' . htmlspecialchars($ubicacionValor, ENT_QUOTES, 'UTF-8') . '</p>';
        } else {
            $lineaUbicacionTexto = "📌 Lugar: {$ubicacionValor}";
            $lineaUbicacionHtml = '<p style="margin:6px 0;font-size:14px;color:#1e293b;">📌 <strong>Lugar:</strong> ' . htmlspecialchars($ubicacionValor, ENT_QUOTES, 'UTF-8') . '</p>';
        }

        $asunto = "📅 Recordatorio de Reunión COPASST ({$fecha}) — {$empresa}";

        $textoPlano = "¡Hola! Te recordamos que tenemos programada nuestra reunión del COPASST.\n\n"
            . "📅 Fecha: {$fecha}\n"
            . "🕒 Hora: {$horaTexto}\n"
            . "📍 Modalidad: {$modalidadLabel}\n"
            . "{$lineaUbicacionTexto}\n\n"
            . "Agradecemos tu puntual asistencia y participación. Tu compromiso es fundamental para fortalecer la Seguridad y Salud en el Trabajo y dar seguimiento a los compromisos del comité.\n\n"
            . "¡Te esperamos!";

        $empresaEsc = htmlspecialchars($empresa, ENT_QUOTES, 'UTF-8');
        $fechaEsc = htmlspecialchars($fecha, ENT_QUOTES, 'UTF-8');
        $horaEsc = htmlspecialchars($horaTexto, ENT_QUOTES, 'UTF-8');
        $modalidadEsc = htmlspecialchars($modalidadLabel, ENT_QUOTES, 'UTF-8');

        $sentCount = 0;
        $failedCount = 0;
        $skippedCount = 0;
        $seenEmails = [];

        foreach ($recipients as $rec) {
            if (!is_array($rec)) {
                $skippedCount++;
                continue;
            }
            $email = strtolower(trim((string) ($rec['email'] ?? '')));
            $nombre = trim((string) ($rec['name'] ?? 'Integrante COPASST'));

            if (!esCorreoEnrutable($email) || isset($seenEmails[$email])) {
                $skippedCount++;
                continue;
            }
            $seenEmails[$email] = true;

            $saludo = $nombre !== ''
                ? "¡Hola <strong>" . htmlspecialchars($nombre, ENT_QUOTES, 'UTF-8') . "</strong>! Te recordamos que tenemos programada nuestra reunión del COPASST."
                : "¡Hola! Te recordamos que tenemos programada nuestra reunión del COPASST.";

            $html = <<<HTML
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Recordatorio Reunión COPASST</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:28px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:linear-gradient(135deg,#0f172a 0%,#0f766e 100%);padding:24px 30px;color:#ffffff;">
              <p style="margin:0;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#99f6e4;font-weight:700;">COPASST • {$empresaEsc}</p>
              <h1 style="margin:6px 0 0 0;font-size:20px;font-weight:700;color:#ffffff;">Recordatorio de Reunión del COPASST</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 30px;color:#1e293b;font-size:15px;line-height:1.6;">
              <p style="margin:0 0 18px 0;">{$saludo}</p>
              <div style="background-color:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #0f766e;border-radius:10px;padding:16px 20px;margin:0 0 20px 0;">
                <p style="margin:6px 0;font-size:14px;color:#1e293b;">📅 <strong>Fecha:</strong> {$fechaEsc}</p>
                <p style="margin:6px 0;font-size:14px;color:#1e293b;">🕒 <strong>Hora:</strong> {$horaEsc}</p>
                <p style="margin:6px 0;font-size:14px;color:#1e293b;">📍 <strong>Modalidad:</strong> {$modalidadEsc}</p>
                {$lineaUbicacionHtml}
              </div>
              <p style="margin:0 0 14px 0;color:#334155;font-size:14px;">
                Agradecemos tu puntual asistencia y participación. Tu compromiso es fundamental para fortalecer la Seguridad y Salud en el Trabajo y dar seguimiento a los compromisos del comité.
              </p>
              <p style="margin:0;font-size:15px;font-weight:700;color:#0f766e;">¡Te esperamos!</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:16px 30px;text-align:center;border-top:1px solid #e2e8f0;">
              <p style="margin:0;font-size:11px;color:#64748b;">AGAE Integral 360+ • Gestión de Seguridad y Salud en el Trabajo</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;

            $ok = enviarCorreoRobusto($smtp, $remitente, $remitenteNombre, $email, $asunto, $html, $textoPlano);
            if ($ok) {
                $sentCount++;
            } else {
                $failedCount++;
            }
        }

        registrarAuditoriaCorreo([
            'tipo' => 'NOTIFICACION_REUNION_COPASST',
            'fecha' => date('Y-m-d H:i:s'),
            'empresa' => $empresa,
            'fechaReunion' => $fecha,
            'horaReunion' => $horaTexto,
            'modalidad' => $modalidadRaw,
            'enviados' => $sentCount,
            'fallidos' => $failedCount,
            'omitidos' => $skippedCount
        ]);

        responder(200, [
            'ok' => true,
            'sentCount' => $sentCount,
            'failedCount' => $failedCount,
            'skippedCount' => $skippedCount
        ]);
    } catch (Throwable $e) {
        error_log('auth-email.php notificar_reunion_copasst exception: ' . $e->getMessage());
        responder(500, [
            'ok' => false,
            'error' => 'Error al enviar recordatorios de reunión: ' . $e->getMessage()
        ]);
    }
}

responder(400, ['ok' => false, 'error' => 'Acción no reconocida.']);

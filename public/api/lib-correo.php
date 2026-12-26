<?php
/**
 * AGAE SOLUTIONS — Envío de correo compartido (SMTP autenticado con respaldo en mail() nativo).
 * Usado por auth-email.php y copasst.php (códigos OTP de votación).
 */
declare(strict_types=1);

// Este archivo solo se incluye; quien lo incluye define AGAE_CORREO_LIB antes del require.
if (!defined('AGAE_CORREO_LIB')) {
    http_response_code(404);
    exit;
}

/** Configuración SMTP de config-correo.php (o null si no existe). */
function correoConfigSmtp(): ?array
{
    static $cfg = false;
    if ($cfg === false) {
        if (!defined('AGAE_CORREO')) define('AGAE_CORREO', true);
        $archivo = __DIR__ . '/config-correo.php';
        $leido = is_file($archivo) ? (require $archivo) : null;
        $cfg = is_array($leido) ? $leido : null;
    }
    return $cfg;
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

    $inlineAdjuntos = [];
    $fileAdjuntos = [];
    foreach ($adjuntosValidos as $adj) {
        if (!empty($adj['cid'])) {
            $inlineAdjuntos[] = $adj;
        } else {
            $fileAdjuntos[] = $adj;
        }
    }

    if (!empty($inlineAdjuntos) && empty($fileAdjuntos)) {
        $relBoundary = 'AGAE_REL_' . md5((string) microtime(true) . '_rel');
        $cuerpo = "--$relBoundary\r\n"
            . "Content-Type: multipart/alternative; boundary=\"$altBoundary\"\r\n\r\n"
            . $bloqueAlt . "\r\n\r\n";

        foreach ($inlineAdjuntos as $adj) {
            $nombreAdj = preg_replace('/[^a-zA-Z0-9._-]/', '_', (string) $adj['nombre']) ?: 'imagen.jpg';
            $tipoMime = !empty($adj['tipo']) ? (string) $adj['tipo'] : 'image/jpeg';
            $cid = preg_replace('/[^a-zA-Z0-9._@-]/', '', (string) $adj['cid']) ?: 'agae_img';
            $b64Limpio = preg_replace('/\s+/', '', (string) $adj['contenidoBase64']) ?? '';

            $cuerpo .= "--$relBoundary\r\n"
                . "Content-Type: {$tipoMime}; name=\"{$nombreAdj}\"\r\n"
                . "Content-Disposition: inline; filename=\"{$nombreAdj}\"\r\n"
                . "Content-ID: <{$cid}>\r\n"
                . "Content-Transfer-Encoding: base64\r\n\r\n"
                . rtrim(chunk_split($b64Limpio, 76, "\r\n")) . "\r\n\r\n";
        }
        $cuerpo .= "--$relBoundary--";

        return [
            'contentType' => "multipart/related; boundary=\"$relBoundary\"",
            'body' => $cuerpo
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
        $isCid = !empty($adj['cid']);
        $cidLine = $isCid ? ('Content-ID: <' . preg_replace('/[^a-zA-Z0-9._@-]/', '', (string) $adj['cid']) . ">\r\n") : '';
        $disp = $isCid ? 'inline' : 'attachment';

        $cuerpo .= "--$mixedBoundary\r\n"
            . "Content-Type: {$tipoMime}; name=\"{$nombreAdj}\"\r\n"
            . "Content-Disposition: {$disp}; filename=\"{$nombreAdj}\"\r\n"
            . $cidLine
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
    $extraParams = filter_var($de, FILTER_VALIDATE_EMAIL) ? "-f{$de}" : '';
    if ($extraParams !== '') {
        return (bool) @mail($para, $subjectEncoded, $mimeArmado['body'], implode("\r\n", $cabeceras), $extraParams);
    }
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

<?php
/**
 * AGAE SOLUTIONS — Control de acceso y bloqueo compartidos por los endpoints de módulos
 * (reportes, sociodemográfico, encuestas, inspecciones, COPASST, sugerencias, IA).
 *
 * Regla: los formularios públicos (QR, enlaces a trabajadores) solo pueden ENVIAR datos nuevos.
 * Listar, modificar, limpiar o administrar exige la sesión de la empresa dueña de esos datos
 * (o el token de Super-Admin).
 */
declare(strict_types=1);

// Este archivo solo se incluye; quien lo incluye define AGAE_MODULOS_LIB antes del require.
if (!defined('AGAE_MODULOS_LIB')) {
    http_response_code(404);
    exit;
}
if (!defined('AGAE_AUTH_LIB')) {
    define('AGAE_AUTH_LIB', true);
}
require_once __DIR__ . '/lib-auth-sesion.php';

/**
 * Llaves de empresa (tenant) que una sesión puede consultar. La primera es la canónica
 * (la misma que usa estado-empresa.php). Para cuentas SIN NIT también se acepta el nombre de la
 * empresa normalizado, que es la llave que `resolveCurrentTenantId()` usaba en esos casos.
 */
function sesionClavesEmpresa(array $sesion): array
{
    $claves = [tenantClaveDeSesion($sesion)];
    if (tenantClaveNormalizada((string) ($sesion['nit'] ?? '')) === '') {
        $empresa = preg_replace('/[^a-z0-9]/', '', strtolower((string) ($sesion['empresa'] ?? ''))) ?? '';
        if (!in_array($empresa, ['', 'empresacliente', 'miempresa', 'default', 'demo', 'general'], true)) {
            $claves[] = $empresa;
        }
    }
    return array_values(array_unique(array_filter($claves, fn ($c) => $c !== '' && $c !== 'default')));
}

/** Quién hace la petición: Super-Admin, sesión de una empresa o anónimo (formulario público). */
function moduloContextoAcceso(): array
{
    $sesion = sesionVerificarToken();
    return [
        'admin' => adminPeticionValida(),
        'sesion' => $sesion,
        'claves' => $sesion !== null ? sesionClavesEmpresa($sesion) : [],
    ];
}

function moduloResponderJson(int $codigo, array $datos): void
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

/** Exige sesión de cliente o Super-Admin; si no hay, responde 401 y termina. */
function moduloExigirSesion(array $ctx): void
{
    if (!$ctx['admin'] && $ctx['sesion'] === null) {
        moduloResponderJson(401, [
            'ok' => false,
            'sesionExpirada' => true,
            'error' => 'Sesión no válida o expirada. Inicia sesión nuevamente.'
        ]);
    }
}

/** ¿El registro guardado con esta llave de empresa pertenece a quien pregunta? */
function moduloTenantPermitido(array $ctx, string $tenant): bool
{
    if ($ctx['admin']) return true;
    $t = strtolower(trim($tenant));
    return $t !== '' && in_array($t, $ctx['claves'], true);
}

/** Llave canónica de la sesión (para registrar datos creados desde la plataforma). */
function moduloTenantPrincipal(array $ctx, string $porDefecto = 'default'): string
{
    return $ctx['claves'][0] ?? $porDefecto;
}

/**
 * Bloqueo exclusivo del archivo de datos de un módulo mientras se lee → modifica → escribe,
 * para que dos envíos simultáneos no se pisen. Devuelve el manejador (o null si no se pudo).
 */
function moduloBloquear(string $rutaDatos, int $esperaMaxSeg = 15)
{
    $fp = @fopen($rutaDatos . '.lock', 'c');
    if ($fp === false) return null;
    $limite = microtime(true) + $esperaMaxSeg;
    do {
        if (flock($fp, LOCK_EX | LOCK_NB)) return $fp;
        usleep(100000);
    } while (microtime(true) < $limite);
    fclose($fp);
    return null;
}

function moduloLiberar($fp): void
{
    if (is_resource($fp)) {
        flock($fp, LOCK_UN);
        fclose($fp);
    }
}

/** Escritura atómica (temporal + rename) de un archivo de datos protegido con cabecera PHP 404. */
function moduloEscribirAtomico(string $ruta, string $contenido): bool
{
    $tmp = $ruta . '.tmp-' . bin2hex(random_bytes(4));
    if (@file_put_contents($tmp, $contenido) === false) return false;
    if (!@rename($tmp, $ruta)) {
        @unlink($tmp);
        return false;
    }
    return true;
}

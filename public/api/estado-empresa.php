<?php
/**
 * AGAE SOLUTIONS — Estado integral por empresa (Multi-Tenant) — Custodia Legal 20 Años Dec. 1072/2015
 *
 * Almacenamiento: ver `lib-estado-tenants.php` (archivo por empresa con escritura atómica, bloqueo
 * `flock` por empresa en cada guardado, copia opcional en MySQL y respaldos rotativos).
 *
 * Acciones:
 *   GET  ?accion=obtener&tenant=xxx   -> Recupera el estado integral de la organización
 *   POST ?accion=guardar&tenant=xxx   -> Fusiona y guarda el estado integral de la organización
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

define('AGAE_TENANT_LIB', true);
require_once __DIR__ . '/lib-estado-tenants.php';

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
    // Metadatos que solo asigna el servidor
    unset($statePayload['updatedAtServer'], $statePayload['dbEngine']);

    // Si viene una caracterización válida, levantar cualquier rastro de baja previa sobre este NIT o correo
    // (PENDIENTE paso 3 del plan: exigir autenticación antes de permitir esto)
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
                            TENANT_CABECERA_PROTEGIDA . json_encode($cfgData, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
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

    $permitirTrabajadoresVacios = !empty($cuerpo['allowEmptyWorkers']);

    // Leer → fusionar → escribir DENTRO del bloqueo: así dos guardados simultáneos
    // (p. ej. trabajadores y organización) no se pisan entre sí.
    $exito = conBloqueoTenant($tenantBody, function () use ($tenantBody, $statePayload, $permitirTrabajadoresVacios): bool {
        $actual = leerEstadoTenant($tenantBody) ?? [];
        if (
            isset($statePayload['workers']) &&
            is_array($statePayload['workers']) &&
            count($statePayload['workers']) === 0 &&
            !empty($actual['workers']) &&
            is_array($actual['workers']) &&
            !$permitirTrabajadoresVacios
        ) {
            $statePayload['workers'] = $actual['workers'];
        }
        $fusionado = array_merge($actual, $statePayload);
        return guardarEstadoTenant($tenantBody, $fusionado);
    });

    if ($exito === null) {
        responder(503, [
            'ok' => false,
            'tenantId' => $tenantBody,
            'error' => 'El servidor está ocupado guardando otros cambios de esta empresa. Reintente en unos segundos.'
        ]);
    }

    responder($exito ? 200 : 500, [
        'ok' => $exito,
        'tenantId' => $tenantBody,
        'updatedAt' => date('c')
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no válida']);

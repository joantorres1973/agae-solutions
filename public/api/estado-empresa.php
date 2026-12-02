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
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Token, X-Requested-With, X-Tenant-Id');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

define('AGAE_TENANT_LIB', true);
require_once __DIR__ . '/lib-estado-tenants.php';
define('AGAE_AUTH_LIB', true);
require_once __DIR__ . '/lib-auth-sesion.php';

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

// Aula Virtual pública (?aula=…&nit=…): SIN sesión, pero SOLO el catálogo de cursos publicados y los
// datos visibles de la empresa. Nunca trabajadores, certificados ni el resto de la base de la empresa.
if ($accion === 'aula_publica') {
    if ($tenantQuery === '' || $tenantQuery === 'default' || $tenantQuery === 'demo') {
        responder(200, ['ok' => true, 'state' => null]);
    }
    if (verificarEstadoAdministrativoTenant($tenantQuery) !== null) {
        responder(200, ['ok' => true, 'state' => null]);
    }
    $estado = leerEstadoTenant($tenantQuery);
    if ($estado === null) {
        responder(200, ['ok' => true, 'state' => null]);
    }
    $cursos = array_values(array_filter(
        is_array($estado['trainingState']['virtualCourses'] ?? null) ? $estado['trainingState']['virtualCourses'] : [],
        fn ($c) => is_array($c) && !empty($c['isPublished'])
    ));
    $org = is_array($estado['organization'] ?? null) ? $estado['organization'] : [];
    responder(200, [
        'ok' => true,
        'tenantId' => $tenantQuery,
        'state' => [
            'organization' => [
                'name' => (string) ($org['name'] ?? ''),
                'nit' => (string) ($org['nit'] ?? ''),
                'logoUrl' => (string) ($org['logoUrl'] ?? '')
            ],
            'trainingState' => ['virtualCourses' => $cursos]
        ]
    ]);
}

// ---------------------------------------------------------------------------
// Todo lo demás exige sesión: token de sesión válido (Authorization: Bearer …).
// Antes cualquiera con un NIT podía leer o sobrescribir la base completa de una empresa.
// ---------------------------------------------------------------------------
$sesion = sesionVerificarToken();
if ($sesion === null) {
    responder(401, ['ok' => false, 'sesionExpirada' => true, 'error' => 'Sesión no válida o expirada. Inicia sesión nuevamente.']);
}
$tenantSesion = tenantClaveDeSesion($sesion);

if ($accion === 'obtener') {
    if ($tenantQuery === '' || $tenantQuery === 'default' || $tenantQuery === 'demo') {
        responder(200, ['ok' => true, 'state' => null]);
    }
    $bloqueo = verificarEstadoAdministrativoTenant($tenantQuery);
    if ($bloqueo !== null) {
        responder($bloqueo['codigo'], $bloqueo['payload']);
    }
    $estado = leerEstadoTenant($tenantQuery);

    if ($tenantQuery !== $tenantSesion) {
        // Otra llave: solo se permite leer datos guardados con una llave ANTIGUA de esta misma empresa
        // (migración "prueba2" → "2" o del NIT de la organización), y solo si se confirma que son suyos.
        if ($estado !== null && !tenantEstadoPerteneceASesion($estado, $sesion)) {
            responder(403, ['ok' => false, 'error' => 'No tienes acceso a los datos de esta empresa.']);
        }
    }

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

    // Solo se puede escribir en la empresa de la propia sesión
    if ($tenantBody !== $tenantSesion) {
        responder(403, ['ok' => false, 'error' => 'No tienes permiso para modificar los datos de esta empresa.']);
    }

    // NOTA: antes este endpoint levantaba la "baja" de una empresa eliminada por el Super-Admin al recibir
    // una caracterización (sin autenticación). Se eliminó: el registro y el inicio de sesión
    // (auth.php → limpiarBajaSuperAdmin) ya se encargan de eso de forma controlada.

    $bloqueo = verificarEstadoAdministrativoTenant($tenantBody);
    if ($bloqueo !== null) {
        responder($bloqueo['codigo'], $bloqueo['payload']);
    }

    $permitirTrabajadoresVacios = !empty($cuerpo['allowEmptyWorkers']);

    // Leer → fusionar → escribir DENTRO del bloqueo: así dos guardados simultáneos
    // (p. ej. trabajadores y organización) no se pisan entre sí.
    $exito = conBloqueoTenant($tenantBody, function () use ($tenantBody, $statePayload, $permitirTrabajadoresVacios): bool {
        $actual = leerEstadoTenant($tenantBody) ?? [];
        // Trabajadores: fusión por trabajador (nunca reemplazo de la lista completa), salvo "purgar"
        if (isset($statePayload['workers']) && is_array($statePayload['workers']) && !$permitirTrabajadoresVacios) {
            $statePayload['workers'] = fusionarTrabajadores(
                is_array($actual['workers'] ?? null) ? $actual['workers'] : [],
                $statePayload['workers']
            );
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

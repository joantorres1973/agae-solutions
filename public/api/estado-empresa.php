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
function leerCursosGlobalesAula(string $tenantQuery): array
{
    $file = __DIR__ . '/data/aula_virtual_global.json';
    if (!file_exists($file)) {
        return [];
    }
    $raw = @file_get_contents($file);
    $decoded = @json_decode((string) $raw, true);
    if (!is_array($decoded)) {
        return [];
    }
    $nit = preg_replace('/[^0-9]/', '', $tenantQuery) ?? '';
    $res = [];
    foreach ($decoded as $c) {
        if (!is_array($c) || empty($c['isPublished'])) {
            continue;
        }
        $targetType = ($c['targetType'] ?? 'ALL') === 'SPECIFIC' ? 'SPECIFIC' : 'ALL';
        $targetNits = array_map(
            static fn ($n) => preg_replace('/[^0-9]/', '', (string) $n) ?? '',
            is_array($c['targetNits'] ?? null) ? $c['targetNits'] : []
        );
        if ($targetType === 'ALL' || ($nit !== '' && in_array($nit, $targetNits, true))) {
            $c['isAdminGlobalCourse'] = true;
            $res[] = $c;
        }
    }
    return $res;
}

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
    $idsExistentes = array_map(static fn ($c) => (string) ($c['id'] ?? ''), $cursos);
    foreach (leerCursosGlobalesAula($tenantQuery) as $cursoGlobal) {
        if (!in_array((string) ($cursoGlobal['id'] ?? ''), $idsExistentes, true)) {
            $cursos[] = $cursoGlobal;
        }
    }
    // Sin la respuesta correcta ni la explicación: la evaluación la califica el servidor (aula_registrar_resultado)
    foreach ($cursos as &$curso) {
        if (is_array($curso['questions'] ?? null)) {
            $curso['questions'] = array_map(static function ($q) {
                if (is_array($q)) unset($q['correctAnswerIndex'], $q['explanation']);
                return $q;
            }, $curso['questions']);
        }
    }
    unset($curso);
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

// Aula Virtual pública: autocompletar nombre y cargo cuando el colaborador ingresa su cédula exacta
if ($accion === 'aula_buscar_trabajador' && $metodo === 'GET') {
    if ($tenantQuery === '' || $tenantQuery === 'default' || $tenantQuery === 'demo') {
        responder(200, ['ok' => true, 'found' => false, 'worker' => null]);
    }
    if (verificarEstadoAdministrativoTenant($tenantQuery) !== null) {
        responder(200, ['ok' => true, 'found' => false, 'worker' => null]);
    }
    $docClean = strtoupper(preg_replace('/[^a-zA-Z0-9]/', '', (string) ($_GET['doc'] ?? '')) ?? '');
    if (strlen($docClean) < 4) {
        responder(200, ['ok' => true, 'found' => false, 'worker' => null]);
    }
    $estado = leerEstadoTenant($tenantQuery);
    $trabajadores = is_array($estado['workers'] ?? null) ? $estado['workers'] : [];
    foreach ($trabajadores as $w) {
        if (!is_array($w)) continue;
        $wDoc = strtoupper(preg_replace('/[^a-zA-Z0-9]/', '', (string) ($w['docNumber'] ?? '')) ?? '');
        if ($wDoc === $docClean) {
            $fullName = trim((string) (($w['firstName'] ?? '') . ' ' . ($w['lastName'] ?? '')));
            $position = trim((string) ($w['position'] ?? ''));
            responder(200, [
                'ok' => true,
                'found' => true,
                'worker' => [
                    'name' => $fullName !== '' ? $fullName : (string) ($w['name'] ?? 'Colaborador'),
                    'position' => $position !== '' ? $position : 'Colaborador'
                ]
            ]);
        }
    }
    responder(200, ['ok' => true, 'found' => false, 'worker' => null]);
}

// Aula Virtual pública: un participante (sin sesión, desde cualquier dispositivo) envía sus RESPUESTAS.
// El servidor califica con las preguntas guardadas (nunca confía en un puntaje enviado por el navegador),
// emite el código del certificado y deja el resultado en la bandeja `aulaResultadosPendientes` de la
// empresa. La plataforma de la empresa lo aplica (certificado, inducción, asistencia, expediente) al
// iniciar sesión y lo confirma con `aula_confirmar_resultados`.
if ($accion === 'aula_registrar_resultado' && $metodo === 'POST') {
    if ($tenantQuery === '' || $tenantQuery === 'default' || $tenantQuery === 'demo') {
        responder(400, ['ok' => false, 'error' => 'Enlace del Aula Virtual incompleto (falta la empresa).']);
    }
    if (verificarEstadoAdministrativoTenant($tenantQuery) !== null) {
        responder(403, ['ok' => false, 'error' => 'El Aula Virtual de esta empresa no está disponible.']);
    }
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($cuerpo)) {
        responder(400, ['ok' => false, 'error' => 'Datos inválidos.']);
    }
    $cursoId = substr(trim((string) ($cuerpo['courseId'] ?? '')), 0, 80);
    $documento = substr(preg_replace('/[^0-9A-Za-z]/', '', (string) ($cuerpo['docNumber'] ?? '')) ?? '', 0, 20);
    $nombre = trim(preg_replace('/\s+/', ' ', strip_tags((string) ($cuerpo['workerName'] ?? ''))) ?? '');
    $nombre = function_exists('mb_substr') ? mb_substr($nombre, 0, 120) : substr($nombre, 0, 120);
    $induccionId = substr(trim((string) ($cuerpo['inductionId'] ?? '')), 0, 80);
    $respuestas = is_array($cuerpo['answers'] ?? null) ? $cuerpo['answers'] : [];
    if ($cursoId === '' || strlen($documento) < 4 || strlen($nombre) < 3) {
        responder(422, ['ok' => false, 'error' => 'Escribe tu número de documento y tu nombre completo.']);
    }

    $resultado = null;
    $error = null;
    conBloqueoTenant($tenantQuery, function () use ($tenantQuery, $cursoId, $documento, $nombre, $induccionId, $respuestas, &$resultado, &$error) {
        $estado = leerEstadoTenant($tenantQuery);
        if ($estado === null) { $error = [404, 'Empresa no encontrada.']; return false; }
        $curso = null;
        foreach ((is_array($estado['trainingState']['virtualCourses'] ?? null) ? $estado['trainingState']['virtualCourses'] : []) as $c) {
            if (is_array($c) && !empty($c['isPublished']) && (string) ($c['id'] ?? '') === $cursoId) { $curso = $c; break; }
        }
        if ($curso === null) {
            foreach (leerCursosGlobalesAula($tenantQuery) as $cg) {
                if ((string) ($cg['id'] ?? '') === $cursoId) { $curso = $cg; break; }
            }
        }
        if ($curso === null) { $error = [404, 'El curso no existe o no está publicado.']; return false; }

        $pendientes = is_array($estado['aulaResultadosPendientes'] ?? null) ? $estado['aulaResultadosPendientes'] : [];
        // Máximo 10 envíos por documento y hora (evita llenar la bandeja de la empresa)
        $haceUnaHora = time() - 3600;
        $recientes = count(array_filter($pendientes, fn ($r) => ($r['docNumber'] ?? '') === $documento && (int) ($r['ts'] ?? 0) > $haceUnaHora));
        if ($recientes >= 10) { $error = [429, 'Demasiados intentos. Espera una hora antes de volver a presentar la evaluación.']; return false; }

        $preguntas = is_array($curso['questions'] ?? null) ? $curso['questions'] : [];
        $correctas = 0;
        foreach ($preguntas as $q) {
            $qid = (string) ($q['id'] ?? '');
            if ($qid !== '' && isset($respuestas[$qid]) && is_numeric($respuestas[$qid])
                && (int) $respuestas[$qid] === (int) ($q['correctAnswerIndex'] ?? -1)) {
                $correctas++;
            }
        }
        $puntaje = (int) round($correctas / max(1, count($preguntas)) * 100);
        $minimo = (int) ($curso['minPassingPercentage'] ?? 80);
        $aprobado = $puntaje >= $minimo;
        $hoy = date('Y-m-d');
        $codigo = $aprobado ? 'AGA-CAP-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3))) : '';

        $respuestasLimpias = [];
        foreach ($respuestas as $k => $v) {
            if (is_numeric($v) && count($respuestasLimpias) < 200) $respuestasLimpias[substr((string) $k, 0, 80)] = (int) $v;
        }
        $registro = [
            'id' => 'aula-' . bin2hex(random_bytes(8)),
            'ts' => time(),
            'courseId' => $cursoId,
            'docNumber' => $documento,
            'workerName' => $nombre,
            'inductionId' => $induccionId,
            'answers' => $respuestasLimpias,
            'scorePercentage' => $puntaje,
            'passed' => $aprobado,
            'certificateCode' => $codigo,
            'issueDate' => $hoy
        ];
        $pendientes[] = $registro;
        // Bandeja acotada: se conservan los 3.000 más recientes
        $estado['aulaResultadosPendientes'] = array_slice($pendientes, -3000);
        if (!guardarEstadoTenant($tenantQuery, $estado)) { $error = [503, 'No se pudo guardar el resultado. Intenta de nuevo.']; return false; }

        $org = is_array($estado['organization'] ?? null) ? $estado['organization'] : [];
        $url = 'https://agae-solutions.com/certificados/verificar/' . $codigo;
        $resultado = [
            'resultId' => $registro['id'],
            'scorePercentage' => $puntaje,
            'minPassingPercentage' => $minimo,
            'passed' => $aprobado,
            'certificate' => $aprobado ? [
                'id' => 'cert-' . $registro['id'],
                'code' => $codigo,
                'courseId' => $cursoId,
                'courseTitle' => (string) ($curso['title'] ?? ''),
                'workerName' => $nombre,
                'workerDocNumber' => $documento,
                'companyName' => (string) ($org['name'] ?? ''),
                'issueDate' => $hoy,
                'hours' => (int) round(((int) ($curso['durationMinutes'] ?? 0)) / 60),
                'scorePercentage' => $puntaje,
                'status' => 'VALIDO',
                'facilitatorName' => (string) ($curso['facilitatorName'] ?? ''),
                'verificationUrl' => $url,
                'qrCodeData' => $url,
                'registeredInMasterWorker' => false
            ] : null
        ];
        return true;
    });
    if ($error !== null) responder($error[0], ['ok' => false, 'error' => $error[1]]);
    if ($resultado === null) responder(503, ['ok' => false, 'error' => 'Servidor ocupado. Intenta de nuevo.']);
    responder(200, ['ok' => true] + $resultado);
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

// La plataforma de la empresa ya aplicó estos resultados del Aula Virtual: quitarlos de la bandeja
if ($accion === 'aula_confirmar_resultados' && $metodo === 'POST') {
    $cuerpo = json_decode((string) file_get_contents('php://input'), true);
    $ids = is_array($cuerpo['ids'] ?? null) ? array_map('strval', $cuerpo['ids']) : [];
    if ($tenantQuery === '' || $tenantQuery !== $tenantSesion) {
        responder(403, ['ok' => false, 'error' => 'No tienes permiso para modificar los datos de esta empresa.']);
    }
    $quitar = array_flip($ids);
    $ok = conBloqueoTenant($tenantQuery, function () use ($tenantQuery, $quitar) {
        $estado = leerEstadoTenant($tenantQuery);
        if ($estado === null) return true;
        $pendientes = is_array($estado['aulaResultadosPendientes'] ?? null) ? $estado['aulaResultadosPendientes'] : [];
        $estado['aulaResultadosPendientes'] = array_values(array_filter($pendientes, fn ($r) => !isset($quitar[(string) ($r['id'] ?? '')])));
        return guardarEstadoTenant($tenantQuery, $estado);
    });
    responder($ok ? 200 : 503, ['ok' => (bool) $ok]);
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
    unset($statePayload['updatedAtServer'], $statePayload['dbEngine'], $statePayload['aulaResultadosPendientes']);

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

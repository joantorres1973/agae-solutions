<?php
/**
 * AGAE SOLUTIONS — API Pública y Administrativa para Elecciones COPASST y Aceptación de Postulaciones
 * Garantiza:
 *   - Validación contra padrón de trabajadores (cédula + OTP)
 *   - Un solo voto por trabajador y proceso
 *   - Separación estricta entre identidad del votante (voterAuditLog) y contenido del voto (ballots)
 *   - Aceptación/rechazo explícito de postulaciones realizadas por terceros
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
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Tenant-Id, X-Auth-Token, X-Admin-Token');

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

function normalizarDoc(string $doc): string
{
    return preg_replace('/[^0-9a-zA-Z]/', '', trim($doc)) ?? '';
}

function sanitizarClave(string $val): string
{
    $clean = preg_replace('/[^0-9a-zA-Z_-]/', '', $val) ?? 'default';
    return $clean !== '' ? $clean : 'default';
}

function rutaArchivoProceso(string $nit, string $token): string
{
    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    $cleanNit = preg_replace('/[^0-9a-zA-Z]/', '', $nit) ?? '';
    $n = sanitizarClave($cleanNit !== '' ? $cleanNit : 'empresa');
    $t = sanitizarClave($token ?: 'default');
    return $dir . "/copasst_{$n}_{$t}.json";
}

function leerProceso(string $nit, string $token): ?array
{
    $ruta = rutaArchivoProceso($nit, $token);
    if (!file_exists($ruta)) {
        return null;
    }
    $raw = @file_get_contents($ruta);
    if ($raw === false) {
        return null;
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : null;
}

function guardarProceso(string $nit, string $token, array $data): bool
{
    $ruta = rutaArchivoProceso($nit, $token);
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    return $json !== false && moduloEscribirAtomico($ruta, $json);
}

function primerNombreVotante(array $worker): string
{
    $nombre = trim((string)($worker['name'] ?? $worker['fullName'] ?? ''));
    $primero = $nombre !== '' ? explode(' ', $nombre)[0] : '';
    return $primero !== '' ? $primero : 'Trabajador';
}

function enmascararContacto(string $email, string $phone): string
{
    if ($email !== '' && strpos($email, '@') !== false) {
        [$user, $dom] = explode('@', $email, 2);
        $prefix = substr($user, 0, min(2, strlen($user)));
        return $prefix . '***@' . $dom;
    }
    if ($phone !== '') {
        $len = strlen($phone);
        return $len > 4 ? str_repeat('*', $len - 4) . substr($phone, -4) : '****';
    }
    return 'Contacto registrado';
}

define('AGAE_CORREO_LIB', true);
require_once __DIR__ . '/lib-correo.php';
define('AGAE_MODULOS_LIB', true);
require_once __DIR__ . '/lib-modulos.php';
$ctx = moduloContextoAcceso();

$accion = $_GET['accion'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body = [];
if ($method === 'POST') {
    $rawBody = file_get_contents('php://input');
    $decoded = json_decode($rawBody ?: '{}', true);
    if (is_array($decoded)) {
        $body = $decoded;
    }
}

$nit = (string)($body['nit'] ?? $_GET['nit'] ?? '');
$token = (string)($body['token'] ?? $_GET['token'] ?? '');

// Administrar el proceso (sincronizar padrón/candidatos, ver votos y padrón con cédulas) es solo para la
// empresa dueña. El token de la elección viaja en los enlaces públicos de votación: no basta como permiso.
if (in_array($accion, ['sync_election', 'get_admin_sync'], true)) {
    moduloExigirSesion($ctx);
    if (!moduloTenantPermitido($ctx, tenantClaveNormalizada($nit))) {
        responder(403, ['ok' => false, 'error' => 'No tienes permiso para administrar el proceso electoral de esta empresa.']);
    }
}

// Toda escritura (votos, postulaciones, sincronización) se hace con el proceso bloqueado: antes dos votos
// simultáneos podían leer el mismo archivo y uno de los dos se perdía. El bloqueo se libera al terminar.
if ($method === 'POST' && $nit !== '' && $token !== '') {
    $bloqueoProceso = moduloBloquear(rutaArchivoProceso($nit, $token));
    if ($bloqueoProceso === null) {
        responder(503, ['ok' => false, 'error' => 'Hay muchos votos llegando al mismo tiempo. Intenta de nuevo en unos segundos.']);
    }
}

if ($accion === 'sync_election' && $method === 'POST') {
    if ($nit === '' || $token === '') {
        responder(400, ['ok' => false, 'error' => 'NIT y token requeridos.']);
    }
    $existente = leerProceso($nit, $token) ?? [];
    $incomingCandidates = is_array($body['candidates'] ?? null) ? $body['candidates'] : [];
    $incomingCensus = is_array($body['voterCensus'] ?? null) ? $body['voterCensus'] : [];
    $existingPublicNoms = !empty($body['resetPublicNominations'])
        ? []
        : (is_array($existente['publicNominations'] ?? null) ? $existente['publicNominations'] : []);

    // Fusionar candidatos del admin + postulaciones públicas sin duplicados
    $mergedCandidates = $incomingCandidates;
    $seenWorkerIds = [];
    foreach ($mergedCandidates as $c) {
        $wid = (string)($c['workerId'] ?? '');
        if ($wid !== '') $seenWorkerIds[$wid] = true;
    }
    foreach ($existingPublicNoms as $pn) {
        $wid = (string)($pn['workerId'] ?? '');
        if ($wid !== '' && !isset($seenWorkerIds[$wid])) {
            $mergedCandidates[] = $pn;
            $seenWorkerIds[$wid] = true;
        }
    }

    $nuevo = [
        'companyName' => (string)($body['companyName'] ?? ($existente['companyName'] ?? 'Empresa')),
        'committeeType' => (string)($body['committeeType'] ?? ($existente['committeeType'] ?? 'COPASST')),
        'nit' => $nit,
        'token' => $token,
        'isVotingOpen' => (bool)($body['isVotingOpen'] ?? false),
        'isClosed' => (bool)($body['isClosed'] ?? false),
        'nominationsClosed' => (bool)($body['nominationsClosed'] ?? false),
        'convocation' => $body['convocation'] ?? ($existente['convocation'] ?? null),
        'candidates' => $mergedCandidates,
        'publicNominations' => $existingPublicNoms,
        'voterCensus' => count($incomingCensus) > 0
            ? $incomingCensus
            : (is_array($existente['voterCensus'] ?? null) ? $existente['voterCensus'] : []),
        'ballots' => !empty($body['resetPublicNominations'])
            ? []
            : (is_array($existente['ballots'] ?? null) ? $existente['ballots'] : []),
        'voterAuditLog' => !empty($body['resetPublicNominations'])
            ? []
            : (is_array($existente['voterAuditLog'] ?? null) ? $existente['voterAuditLog'] : []),
        'otps' => is_array($existente['otps'] ?? null) ? $existente['otps'] : [],
        'nominationResponses' => is_array($existente['nominationResponses'] ?? null) ? $existente['nominationResponses'] : [],
        'updatedAt' => date('c')
    ];

    // Aplicar respuestas de aceptación previas si existen
    foreach ($nuevo['candidates'] as &$cand) {
        $accTok = $cand['acceptanceToken'] ?? '';
        if ($accTok !== '' && isset($nuevo['nominationResponses'][$accTok])) {
            $resp = $nuevo['nominationResponses'][$accTok];
            $cand['workflowStatus'] = $resp['decision'];
            $cand['acceptanceDate'] = $resp['respondedAt'] ?? null;
            $cand['rejectionReason'] = $resp['rejectionReason'] ?? null;
        }
    }
    unset($cand);

    $savedOk = guardarProceso($nit, $token, $nuevo);
    if (!$savedOk) {
        responder(500, ['ok' => false, 'error' => 'No se pudo guardar el proceso electoral en el servidor.']);
    }
    responder(200, [
        'ok' => true,
        'message' => 'Proceso electoral COPASST sincronizado.',
        'publicNominations' => $nuevo['publicNominations'],
        'candidates' => $nuevo['candidates'],
        'voterAuditLog' => $nuevo['voterAuditLog']
    ]);
}

if ($accion === 'get_public_state') {
    $proc = leerProceso($nit, $token);
    if (!$proc) {
        responder(404, ['ok' => false, 'error' => 'No se encontró un proceso electoral activo para este enlace.']);
    }

    $aceptarToken = (string)($_GET['aceptar'] ?? '');
    $pendingNomination = null;
    if ($aceptarToken !== '') {
        foreach (($proc['candidates'] ?? []) as $c) {
            if (($c['acceptanceToken'] ?? '') === $aceptarToken) {
                $pendingNomination = [
                    'candidateId' => $c['id'] ?? '',
                    'workerName' => $c['workerName'] ?? '',
                    'role' => $c['role'] ?? '',
                    'area' => $c['area'] ?? '',
                    'photoUrl' => $c['photoUrl'] ?? '',
                    'nominationModality' => $c['nominationModality'] ?? 'COMPANERO',
                    'nominatedByName' => $c['nominatedByName'] ?? 'Administración / Compañero',
                    'workflowStatus' => $c['workflowStatus'] ?? 'PENDIENTE_ACEPTACION',
                    'acceptanceToken' => $aceptarToken
                ];
                break;
            }
        }
    }

    // Combinar candidatos sincronizados + postulaciones públicas sin duplicados
    $allCandidates = is_array($proc['candidates'] ?? null) ? $proc['candidates'] : [];
    $seenIds = [];
    foreach ($allCandidates as $c) {
        $wid = (string)($c['workerId'] ?? '');
        if ($wid !== '') $seenIds[$wid] = true;
    }
    foreach (($proc['publicNominations'] ?? []) as $pn) {
        $wid = (string)($pn['workerId'] ?? '');
        if ($wid !== '' && !isset($seenIds[$wid])) {
            $allCandidates[] = $pn;
            $seenIds[$wid] = true;
        }
    }

    // Indexar censo por workerId para enriquecer nombres si faltan
    $censusById = [];
    foreach (($proc['voterCensus'] ?? []) as $w) {
        $wid = (string)($w['id'] ?? $w['workerId'] ?? '');
        if ($wid !== '') {
            $censusById[$wid] = $w;
        }
    }

    $habilitados = [];
    foreach ($allCandidates as $c) {
        $wf = $c['workflowStatus'] ?? '';
        $st = $c['status'] ?? '';
        if ($wf === 'CANDIDATO_HABILITADO' || ($st === 'ACEPTADO' && $wf === '') || $st === 'POSTULADO' || $st === 'HABILITADO') {
            $wid = (string)($c['workerId'] ?? '');
            $wInfo = $censusById[$wid] ?? null;
            $resolvedName = (string)($c['workerName'] ?? '');
            if (($resolvedName === '' || $resolvedName === $wid) && $wInfo) {
                $resolvedName = (string)($wInfo['name'] ?? $wInfo['fullName'] ?? $resolvedName);
            }
            $habilitados[] = [
                'id' => $c['id'] ?? '',
                'workerId' => $wid,
                'workerName' => $resolvedName !== '' ? $resolvedName : $wid,
                'role' => (string)($c['role'] ?? $c['workerPosition'] ?? ($wInfo['role'] ?? '')),
                'area' => (string)($c['area'] ?? $c['workerArea'] ?? ($wInfo['area'] ?? '')),
                'photoUrl' => (string)($c['photoUrl'] ?? ($wInfo['photoUrl'] ?? '')),
                'proposalBrief' => $c['proposalBrief'] ?? ''
            ];
        }
    }

    responder(200, [
        'ok' => true,
        'companyName' => $proc['companyName'] ?? 'Empresa',
        'committeeType' => $proc['committeeType'] ?? 'COPASST',
        'nit' => $proc['nit'] ?? $nit,
        'isVotingOpen' => (bool)($proc['isVotingOpen'] ?? false),
        'isClosed' => (bool)($proc['isClosed'] ?? false),
        'nominationsClosed' => (bool)($proc['nominationsClosed'] ?? false),
        'convocation' => $proc['convocation'] ?? null,
        'candidates' => $habilitados,
        'pendingNomination' => $pendingNomination
    ]);
}

if ($accion === 'register_candidate_public' && $method === 'POST') {
    $proc = leerProceso($nit, $token);
    if (!$proc) {
        responder(404, ['ok' => false, 'error' => 'Proceso electoral no encontrado.']);
    }
    if (!empty($proc['nominationsClosed']) || !empty($proc['isClosed'])) {
        responder(403, ['ok' => false, 'error' => 'Las postulaciones ya fueron cerradas formalmente. No se admiten nuevas inscripciones.']);
    }
    $docInput = preg_replace('/[^0-9A-Za-z]/', '', (string)($body['docNumber'] ?? ''));
    $proposal = trim((string)($body['proposalBrief'] ?? ''));
    if ($docInput === '') {
        responder(400, ['ok' => false, 'error' => 'Ingrese su número de cédula para validar su registro.']);
    }

    $matchedWorker = null;
    foreach (($proc['voterCensus'] ?? []) as $w) {
        $wDoc = preg_replace('/[^0-9A-Za-z]/', '', (string)($w['docNumber'] ?? ''));
        if ($wDoc !== '' && strcasecmp($wDoc, $docInput) === 0) {
            $matchedWorker = $w;
            break;
        }
    }
    if (!$matchedWorker) {
        responder(404, ['ok' => false, 'error' => 'Su cédula no figura en la Base Maestra de Trabajadores habilitados para esta empresa.']);
    }

    $workerId = (string)($matchedWorker['workerId'] ?? $matchedWorker['id'] ?? '');
    $existingList = array_merge($proc['candidates'] ?? [], $proc['publicNominations'] ?? []);
    foreach ($existingList as $c) {
        $cWid = (string)($c['workerId'] ?? '');
        $cDoc = normalizarDoc((string)($c['docNumber'] ?? ''));
        if (($workerId !== '' && $cWid === $workerId) || ($cDoc !== '' && strcasecmp($cDoc, $docInput) === 0)) {
            responder(409, ['ok' => false, 'error' => 'Ya se encuentra postulado en este proceso electoral.']);
        }
    }

    $committeeLabel = (($proc['committeeType'] ?? 'COPASST') === 'CCL') ? 'Comité de Convivencia Laboral (COCOLA)' : 'COPASST';
    $newCand = [
        'id' => 'cand-pub-' . time() . '-' . substr(bin2hex(random_bytes(2)), 0, 4),
        'workerId' => $workerId,
        'docNumber' => (string)($matchedWorker['docNumber'] ?? $docInput),
        'workerName' => (string)($matchedWorker['name'] ?? $matchedWorker['fullName'] ?? $matchedWorker['workerName'] ?? 'Trabajador'),
        'role' => (string)($matchedWorker['position'] ?? $matchedWorker['role'] ?? 'Colaborador'),
        'area' => (string)($matchedWorker['area'] ?? 'General'),
        'photoUrl' => (string)($matchedWorker['photoUrl'] ?? ''),
        'registrationDate' => date('Y-m-d'),
        'proposalBrief' => $proposal !== '' ? $proposal : "Postulación voluntaria al {$committeeLabel}",
        'status' => 'ACEPTADO',
        'workflowStatus' => 'CANDIDATO_HABILITADO',
        'nominationModality' => 'AUTOPOSTULACION',
        'votesCount' => 0,
        'isElected' => false
    ];

    if (!is_array($proc['publicNominations'] ?? null)) {
        $proc['publicNominations'] = [];
    }
    $proc['publicNominations'][] = $newCand;
    $proc['candidates'][] = $newCand;
    guardarProceso($nit, $token, $proc);

    responder(200, [
        'ok' => true,
        'message' => 'Postulación registrada exitosamente.',
        'candidate' => $newCand
    ]);
}

if ($accion === 'respond_nomination' && $method === 'POST') {
    $proc = leerProceso($nit, $token);
    if (!$proc) {
        responder(404, ['ok' => false, 'error' => 'Proceso no encontrado.']);
    }
    $accTok = (string)($body['acceptanceToken'] ?? '');
    $decision = (string)($body['decision'] ?? '');
    if ($accTok === '' || !in_array($decision, ['ACEPTADO', 'RECHAZADO'], true)) {
        responder(400, ['ok' => false, 'error' => 'Parámetros de aceptación inválidos.']);
    }

    $found = false;
    foreach ($proc['candidates'] as &$c) {
        if (($c['acceptanceToken'] ?? '') === $accTok) {
            $c['workflowStatus'] = $decision;
            $c['status'] = $decision === 'ACEPTADO' ? 'ACEPTADO' : 'RETIRADO';
            $c['acceptanceDate'] = date('Y-m-d');
            if ($decision === 'RECHAZADO') {
                $c['rejectionReason'] = (string)($body['rejectionReason'] ?? 'Rechazada por el trabajador');
            }
            $found = true;
            break;
        }
    }
    unset($c);

    if (!$found) {
        responder(404, ['ok' => false, 'error' => 'Postulación no encontrada.']);
    }

    $proc['nominationResponses'][$accTok] = [
        'decision' => $decision,
        'respondedAt' => date('Y-m-d'),
        'rejectionReason' => $decision === 'RECHAZADO' ? (string)($body['rejectionReason'] ?? '') : null
    ];
    guardarProceso($nit, $token, $proc);

    responder(200, [
        'ok' => true,
        'decision' => $decision,
        'message' => $decision === 'ACEPTADO'
            ? 'Has aceptado tu postulación al COPASST. El administrador validará los requisitos para habilitar tu candidatura.'
            : 'Has rechazado la postulación. No serás incluido como candidato.'
    ]);
}

if ($accion === 'validate_voter' && $method === 'POST') {
    $proc = leerProceso($nit, $token);
    if (!$proc) {
        responder(404, ['ok' => false, 'error' => 'Proceso electoral no encontrado.']);
    }
    if (!($proc['isVotingOpen'] ?? false) || ($proc['isClosed'] ?? false)) {
        responder(400, ['ok' => false, 'error' => 'La urna electoral no se encuentra abierta en este momento.']);
    }

    $doc = normalizarDoc((string)($body['docNumber'] ?? ''));
    if ($doc === '') {
        responder(400, ['ok' => false, 'error' => 'Ingresa tu número de cédula.']);
    }

    foreach (($proc['voterAuditLog'] ?? []) as $log) {
        if (normalizarDoc((string)($log['voterDocNumber'] ?? '')) === $doc) {
            responder(409, ['ok' => false, 'error' => 'Esta cédula ya registró su voto en este proceso electoral.']);
        }
    }

    $worker = null;
    foreach (($proc['voterCensus'] ?? []) as $w) {
        if (normalizarDoc((string)($w['docNumber'] ?? '')) === $doc) {
            $worker = $w;
            break;
        }
    }
    if (!$worker) {
        responder(403, ['ok' => false, 'error' => 'La cédula ingresada no pertenece al censo de trabajadores activos de la empresa.']);
    }

    responder(200, [
        'ok' => true,
        'workerName' => primerNombreVotante($worker),
        'message' => 'Cédula encontrada en el censo. Solicita tu código de votación.'
    ]);
}

// SEGURIDAD: votar con SOLO la cédula permitía que quien conociera cédulas del padrón votara por otros.
// Ahora todo voto exige el código enviado al correo registrado del trabajador (request_otp + verify_otp_and_vote).
if ($accion === 'cast_vote_direct' && $method === 'POST') {
    responder(410, [
        'ok' => false,
        'error' => 'Por seguridad, para votar debes solicitar el código que se envía a tu correo registrado. Actualiza la página e intenta de nuevo.'
    ]);
}

if ($accion === 'request_otp' && $method === 'POST') {
    $proc = leerProceso($nit, $token);
    if (!$proc) {
        responder(404, ['ok' => false, 'error' => 'Proceso electoral no encontrado.']);
    }
    if (!($proc['isVotingOpen'] ?? false) || ($proc['isClosed'] ?? false)) {
        responder(400, ['ok' => false, 'error' => 'La urna electoral no se encuentra abierta en este momento.']);
    }

    $doc = normalizarDoc((string)($body['docNumber'] ?? ''));
    if ($doc === '') {
        responder(400, ['ok' => false, 'error' => 'Ingresa tu número de cédula.']);
    }

    // Verificar si ya votó
    foreach (($proc['voterAuditLog'] ?? []) as $log) {
        if (normalizarDoc((string)($log['voterDocNumber'] ?? '')) === $doc) {
            responder(409, ['ok' => false, 'error' => 'Esta cédula ya registró su participación en este proceso electoral.']);
        }
    }

    // Buscar en el padrón de trabajadores
    $worker = null;
    foreach (($proc['voterCensus'] ?? []) as $w) {
        if (normalizarDoc((string)($w['docNumber'] ?? '')) === $doc) {
            $worker = $w;
            break;
        }
    }
    if (!$worker) {
        responder(403, ['ok' => false, 'error' => 'La cédula ingresada no pertenece al censo de trabajadores activos de la empresa.']);
    }

    $email = trim((string)($worker['email'] ?? ''));
    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        responder(422, [
            'ok' => false,
            'sinCorreo' => true,
            'error' => 'No tienes un correo registrado en la base de trabajadores. Pide al responsable de SST que lo actualice para poder enviarte tu código de votación.'
        ]);
    }

    // Límite: 1 código por minuto y 5 por hora por cédula (evita usar el sistema para inundar correos)
    $ahora = time();
    $solicitudes = array_values(array_filter(
        is_array($proc['otpSolicitudes'][$doc] ?? null) ? $proc['otpSolicitudes'][$doc] : [],
        fn ($t) => (int) $t > $ahora - 3600
    ));
    if (count($solicitudes) > 0 && $ahora - (int) max($solicitudes) < 60) {
        responder(429, ['ok' => false, 'error' => 'Ya enviamos un código a tu correo. Espera un minuto antes de pedir otro.']);
    }
    if (count($solicitudes) >= 5) {
        responder(429, ['ok' => false, 'error' => 'Superaste el número de códigos permitidos. Intenta de nuevo en una hora.']);
    }

    $otp = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $committeeLabel = (($proc['committeeType'] ?? 'COPASST') === 'CCL') ? 'COCOLA' : 'COPASST';
    $empresaTxt = (string)($proc['companyName'] ?? 'AGAE');
    $nombreHtml = htmlspecialchars(primerNombreVotante($worker), ENT_QUOTES, 'UTF-8');
    $empresaHtml = htmlspecialchars($empresaTxt, ENT_QUOTES, 'UTF-8');
    $asunto = "Tu código de votación {$committeeLabel} - {$empresaTxt}";
    $html = "<p>Hola <strong>{$nombreHtml}</strong>,</p>"
          . "<p>Tu código para votar en la elección del {$committeeLabel} de <strong>{$empresaHtml}</strong> es:</p>"
          . "<h2 style='letter-spacing:6px;color:#0f766e;'>{$otp}</h2>"
          . "<p>Vence en 10 minutos. Tu voto es secreto: este código solo confirma que eres tú quien vota.</p>"
          . "<p style='font-size:12px;color:#64748b;'>Si no solicitaste este código, ignora este correo.</p>";
    $texto = "Tu código de votación {$committeeLabel} ({$empresaTxt}): {$otp}. Vence en 10 minutos.";
    $enviado = enviarCorreoRobusto(correoConfigSmtp(), 'ventas@agaesolutions.com', 'AGAE SOLUTIONS • Elecciones', $email, $asunto, $html, $texto);
    if (!$enviado) {
        responder(503, ['ok' => false, 'error' => 'No fue posible enviar el código a tu correo en este momento. Intenta de nuevo en unos minutos.']);
    }

    $solicitudes[] = $ahora;
    $proc['otpSolicitudes'][$doc] = $solicitudes;
    $proc['otps'][$doc] = [
        'hash' => hash('sha256', $otp),
        'expiresAt' => $ahora + 600,
        'intentos' => 0
    ];
    guardarProceso($nit, $token, $proc);

    responder(200, [
        'ok' => true,
        'workerName' => primerNombreVotante($worker),
        'maskedContact' => enmascararContacto($email, ''),
        'sentByEmail' => true,
        'message' => 'Te enviamos un código de 6 dígitos a tu correo registrado.'
    ]);
}

if ($accion === 'verify_otp_and_vote' && $method === 'POST') {
    $proc = leerProceso($nit, $token);
    if (!$proc) {
        responder(404, ['ok' => false, 'error' => 'Proceso electoral no encontrado.']);
    }
    if (!($proc['isVotingOpen'] ?? false) || ($proc['isClosed'] ?? false)) {
        responder(400, ['ok' => false, 'error' => 'La urna electoral se encuentra cerrada.']);
    }

    $doc = normalizarDoc((string)($body['docNumber'] ?? ''));
    $otp = trim((string)($body['otp'] ?? ''));
    $candidateId = trim((string)($body['candidateId'] ?? ''));

    if ($doc === '' || $otp === '' || $candidateId === '') {
        responder(400, ['ok' => false, 'error' => 'Faltan datos para registrar el voto.']);
    }

    // Validar padrón y duplicado
    foreach (($proc['voterAuditLog'] ?? []) as $log) {
        if (normalizarDoc((string)($log['voterDocNumber'] ?? '')) === $doc) {
            responder(409, ['ok' => false, 'error' => 'Esta cédula ya ejerció su voto en este proceso.']);
        }
    }

    $otpRecord = $proc['otps'][$doc] ?? null;
    if (!$otpRecord || time() > (int)($otpRecord['expiresAt'] ?? 0)) {
        responder(401, ['ok' => false, 'error' => 'El código OTP ha expirado o no fue solicitado.']);
    }
    if (!hash_equals((string)$otpRecord['hash'], hash('sha256', $otp))) {
        $intentos = (int)($otpRecord['intentos'] ?? 0) + 1;
        if ($intentos >= 5) {
            unset($proc['otps'][$doc]);
            guardarProceso($nit, $token, $proc);
            responder(429, ['ok' => false, 'error' => 'Demasiados intentos con un código incorrecto. Solicita un código nuevo.']);
        }
        $proc['otps'][$doc]['intentos'] = $intentos;
        guardarProceso($nit, $token, $proc);
        responder(401, ['ok' => false, 'error' => 'Código incorrecto. Te quedan ' . (5 - $intentos) . ' intentos.']);
    }

    // Validar que el candidato esté habilitado (o sea VOTO_EN_BLANCO)
    $validCandidate = ($candidateId === 'VOTO_EN_BLANCO');
    if (!$validCandidate) {
        // Mismo criterio que el tarjetón público (get_public_state): candidatos sincronizados + postulaciones
        foreach (array_merge($proc['candidates'] ?? [], $proc['publicNominations'] ?? []) as $c) {
            $wf = $c['workflowStatus'] ?? '';
            $st = $c['status'] ?? '';
            $habilitado = $wf === 'CANDIDATO_HABILITADO' || ($st === 'ACEPTADO' && $wf === '')
                || $st === 'POSTULADO' || $st === 'HABILITADO' || ($wf === '' && $st === '');
            if ((string)($c['id'] ?? '') === $candidateId && $habilitado) {
                $validCandidate = true;
                break;
            }
        }
    }
    if (!$validCandidate) {
        responder(400, ['ok' => false, 'error' => 'El candidato seleccionado no está habilitado.']);
    }

    $now = date('Y-m-d H:i:s');
    $receipt = 'COP-' . strtoupper(bin2hex(random_bytes(4)));

    // 1. Registro de participación (SIN candidateId para preservar el secreto del voto)
    $proc['voterAuditLog'][] = [
        'voterDocNumber' => $doc,
        'votedAt' => $now,
        'receiptCode' => $receipt
    ];

    // 2. Registro de urna secreta (SIN docNumber ni nombre del votante)
    $proc['ballots'][] = [
        'ballotId' => bin2hex(random_bytes(8)),
        'candidateId' => $candidateId,
        'votedAt' => $now
    ];

    unset($proc['otps'][$doc]);
    guardarProceso($nit, $token, $proc);

    responder(200, [
        'ok' => true,
        'receiptCode' => $receipt,
        'votedAt' => $now,
        'message' => 'Participación confirmada. Tu voto fue registrado de forma secreta.'
    ]);
}

if ($accion === 'get_admin_sync') {
    $proc = leerProceso($nit, $token);
    if (!$proc) {
        responder(200, [
            'ok' => true,
            'exists' => false,
            'voteCounts' => [],
            'blankVotes' => 0,
            'voterAuditLog' => [],
            'nominationResponses' => []
        ]);
    }

    $counts = [];
    $countsByWorkerId = [];
    $candToWorker = [];
    foreach (array_merge($proc['candidates'] ?? [], $proc['publicNominations'] ?? []) as $c) {
        $cid = (string)($c['id'] ?? '');
        $wid = (string)($c['workerId'] ?? '');
        if ($cid !== '' && $wid !== '') {
            $candToWorker[$cid] = $wid;
        }
    }
    $blankVotes = 0;
    foreach (($proc['ballots'] ?? []) as $b) {
        $cid = (string)($b['candidateId'] ?? '');
        if ($cid === 'VOTO_EN_BLANCO' || $cid === 'BLANCO') {
            $blankVotes++;
        } elseif ($cid !== '') {
            $counts[$cid] = ($counts[$cid] ?? 0) + 1;
            $wid = $candToWorker[$cid] ?? '';
            if ($wid !== '') {
                $countsByWorkerId[$wid] = ($countsByWorkerId[$wid] ?? 0) + 1;
            }
        }
    }

    responder(200, [
        'ok' => true,
        'exists' => true,
        'voteCounts' => $counts,
        'voteCountsByWorkerId' => $countsByWorkerId,
        'blankVotes' => $blankVotes,
        'voterAuditLog' => $proc['voterAuditLog'] ?? [],
        'nominationResponses' => $proc['nominationResponses'] ?? [],
        'nominationsClosed' => (bool)($proc['nominationsClosed'] ?? false),
        'publicNominations' => $proc['publicNominations'] ?? []
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no reconocida.']);

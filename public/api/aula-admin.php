<?php
/**
 * API de Administración del Aula Virtual Global (AGAE Solutions)
 * Permite al Super-Admin crear, editar, asignar (a todas las empresas o a NITs específicos)
 * y eliminar cursos virtuales que se reflejan automáticamente en el Aula Virtual de cada cliente.
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Token, X-Admin-Token');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

define('AGAE_AUTH_LIB', true);
require_once __DIR__ . '/lib-auth-sesion.php';

$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0755, true);
}
$globalCoursesFile = $dataDir . '/aula_virtual_global.json';

function normalizarNitCurso(string $nit): string
{
    $solo = preg_replace('/[^0-9]/', '', $nit) ?? '';
    return $solo;
}

function leerCursosGlobalesArchivo(string $file): array
{
    if (!file_exists($file)) {
        return [];
    }
    $raw = @file_get_contents($file);
    $decoded = @json_decode((string) $raw, true);
    return is_array($decoded) ? array_values(array_filter($decoded, 'is_array')) : [];
}

function guardarCursosGlobalesArchivo(string $file, array $courses): bool
{
    $json = json_encode(array_values($courses), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    return @file_put_contents($file, $json, LOCK_EX) !== false;
}

function sanitizarPreguntasPublicas(array $curso): array
{
    if (is_array($curso['questions'] ?? null)) {
        $curso['questions'] = array_map(static function ($q) {
            if (is_array($q)) {
                unset($q['correctAnswerIndex'], $q['explanation']);
            }
            return $q;
        }, $curso['questions']);
    }
    return $curso;
}

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$accion = (string) ($_GET['accion'] ?? 'listar');

// GET: Listar cursos del Aula Virtual Global
if ($metodo === 'GET' && $accion === 'listar') {
    $cursos = leerCursosGlobalesArchivo($globalCoursesFile);

    if (adminPeticionValida()) {
        echo json_encode([
            'ok' => true,
            'cursos' => $cursos
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $sesion = sesionVerificarToken();
    if (!$sesion) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Sesión requerida para consultar el Aula Virtual.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $nitSesion = normalizarNitCurso((string) ($sesion['nit'] ?? ''));
    $tenantParam = normalizarNitCurso((string) ($_GET['tenant'] ?? ''));
    $nitConsulta = $nitSesion !== '' ? $nitSesion : $tenantParam;

    $visibles = [];
    foreach ($cursos as $curso) {
        if (empty($curso['isPublished'])) {
            continue;
        }
        $targetType = ($curso['targetType'] ?? 'ALL') === 'SPECIFIC' ? 'SPECIFIC' : 'ALL';
        $targetNits = array_map('normalizarNitCurso', is_array($curso['targetNits'] ?? null) ? $curso['targetNits'] : []);
        if ($targetType === 'ALL' || ($nitConsulta !== '' && in_array($nitConsulta, $targetNits, true))) {
            $curso['isAdminGlobalCourse'] = true;
            $visibles[] = sanitizarPreguntasPublicas($curso);
        }
    }

    echo json_encode([
        'ok' => true,
        'cursos' => $visibles
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// POST: Guardar o eliminar (solo Super-Admin)
if ($metodo === 'POST') {
    if (!adminPeticionValida()) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'Solo el Super-Admin puede administrar los cursos globales del Aula Virtual.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $input = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($input)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Cuerpo JSON inválido.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $cursos = leerCursosGlobalesArchivo($globalCoursesFile);

    if ($accion === 'eliminar') {
        $id = trim((string) ($input['id'] ?? ''));
        if ($id === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Falta el id del curso a eliminar.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        $filtrados = array_values(array_filter($cursos, static fn ($c) => (string) ($c['id'] ?? '') !== $id));
        if (!guardarCursosGlobalesArchivo($globalCoursesFile, $filtrados)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'No se pudo guardar el catálogo global.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        echo json_encode(['ok' => true, 'cursos' => $filtrados], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($accion === 'guardar') {
        $cursoIn = is_array($input['curso'] ?? null) ? $input['curso'] : $input;
        $title = trim((string) ($cursoIn['title'] ?? ''));
        if ($title === '') {
            http_response_code(422);
            echo json_encode(['ok' => false, 'error' => 'El título de la capacitación es obligatorio.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $targetType = ($cursoIn['targetType'] ?? 'ALL') === 'SPECIFIC' ? 'SPECIFIC' : 'ALL';
        $rawNits = is_array($cursoIn['targetNits'] ?? null) ? $cursoIn['targetNits'] : [];
        $targetNits = array_values(array_unique(array_filter(array_map('normalizarNitCurso', $rawNits), static fn ($n) => $n !== '')));

        if ($targetType === 'SPECIFIC' && count($targetNits) === 0) {
            http_response_code(422);
            echo json_encode(['ok' => false, 'error' => 'Selecciona al menos una empresa destino o elige "Todas las empresas".'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $now = gmdate('Y-m-d H:i:s');
        $existingId = trim((string) ($cursoIn['id'] ?? ''));
        $isEdit = false;
        $savedCourse = null;

        $coursePayload = [
            'id' => $existingId !== '' ? $existingId : ('CUR-ADMIN-' . time() . '-' . random_int(100, 999)),
            'code' => trim((string) ($cursoIn['code'] ?? '')) !== ''
                ? trim((string) $cursoIn['code'])
                : ('AGA-GLOB-' . str_pad((string) (count($cursos) + 1), 3, '0', STR_PAD_LEFT)),
            'title' => $title,
            'description' => trim((string) ($cursoIn['description'] ?? '')),
            'objective' => trim((string) ($cursoIn['objective'] ?? '')),
            'category' => trim((string) ($cursoIn['category'] ?? 'INDUCCION_GENERAL')),
            'durationMinutes' => max(1, (int) ($cursoIn['durationMinutes'] ?? 60)),
            'targetAudience' => trim((string) ($cursoIn['targetAudience'] ?? 'Todos los trabajadores de la organización')),
            'videoUrl' => trim((string) ($cursoIn['videoUrl'] ?? '')),
            'videoThumbnailUrl' => trim((string) ($cursoIn['videoThumbnailUrl'] ?? '')),
            'slidesUrl' => trim((string) ($cursoIn['slidesUrl'] ?? '')),
            'facilitatorName' => trim((string) ($cursoIn['facilitatorName'] ?? 'AGAE Solutions • Equipo SST')),
            'facilitatorLicense' => trim((string) ($cursoIn['facilitatorLicense'] ?? '')),
            'minPassingPercentage' => max(10, min(100, (int) ($cursoIn['minPassingPercentage'] ?? 80))),
            'questions' => is_array($cursoIn['questions'] ?? null) ? array_values($cursoIn['questions']) : [],
            'isPublished' => isset($cursoIn['isPublished']) ? (bool) $cursoIn['isPublished'] : true,
            'version' => trim((string) ($cursoIn['version'] ?? 'v1.0')),
            'lastUpdated' => substr($now, 0, 10),
            'publicEnrollmentUrlToken' => trim((string) ($cursoIn['publicEnrollmentUrlToken'] ?? '')) !== ''
                ? trim((string) $cursoIn['publicEnrollmentUrlToken'])
                : ('glob-' . bin2hex(random_bytes(4))),
            'isAdminGlobalCourse' => true,
            'targetType' => $targetType,
            'targetNits' => $targetType === 'SPECIFIC' ? $targetNits : [],
            'updatedAt' => $now,
        ];

        foreach ($cursos as $idx => $c) {
            if ((string) ($c['id'] ?? '') === $coursePayload['id']) {
                $coursePayload['createdAt'] = $c['createdAt'] ?? $now;
                $cursos[$idx] = $coursePayload;
                $isEdit = true;
                $savedCourse = $coursePayload;
                break;
            }
        }

        if (!$isEdit) {
            $coursePayload['createdAt'] = $now;
            array_unshift($cursos, $coursePayload);
            $savedCourse = $coursePayload;
        }

        if (!guardarCursosGlobalesArchivo($globalCoursesFile, $cursos)) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'error' => 'No se pudo guardar el curso en el servidor.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        echo json_encode([
            'ok' => true,
            'curso' => $savedCourse,
            'cursos' => $cursos
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

http_response_code(400);
echo json_encode(['ok' => false, 'error' => 'Acción no reconocida.'], JSON_UNESCAPED_UNICODE);

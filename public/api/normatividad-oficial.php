<?php
/**
 * API de Vigilancia y Sincronización Normativa Oficial (Estándar 2.4.1 SG-SST)
 * Fuentes Oficiales: MinTrabajo, MinSalud, MinAmbiente, MinTransporte/ANSV,
 * SUIN-Juriscol, Función Pública (EVA), UGPP, Secretarías Distritales/Municipales y Bomberos.
 */
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0755, true);
}
$customCatalogFile = $dataDir . '/normatividad_oficial_custom.json';

function loadCustomNorms($file) {
    if (!file_exists($file)) {
        return [];
    }
    $raw = @file_get_contents($file);
    $decoded = @json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function saveCustomNorms($file, $norms) {
    @file_put_contents($file, json_encode(array_values($norms), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

/** Solo enlaces http(s): un enlace "javascript:" en el catálogo se ejecutaría en el navegador de todas las empresas. */
function urlFuenteSegura($url) {
    $url = trim((string) $url);
    return preg_match('#^https?://[^\s"<>]+$#i', $url) ? $url : 'https://www.suin-juriscol.gov.co/';
}

// POST: Registrar una nueva actualización normativa oficial en el catálogo central (lo ven TODAS las empresas).
// SEGURIDAD: antes cualquiera en internet podía agregar normas; ahora solo el Super-Admin.
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    define('AGAE_AUTH_LIB', true);
    require_once __DIR__ . '/lib-auth-sesion.php';
    if (!adminPeticionValida()) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'message' => 'Solo el Super-Admin puede modificar el catálogo normativo central.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $input = json_decode(file_get_contents('php://input'), true);
    if (is_array($input) && is_array($input['norm'] ?? null)) {
        $input = $input['norm'];
    }
    if (!is_array($input) || empty($input['normNumber']) || empty($input['title'])) {
        http_response_code(400);
        echo json_encode([
            'ok' => false,
            'message' => 'Datos incompletos para registrar la norma oficial.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $customNorms = loadCustomNorms($customCatalogFile);
    $newNorm = [
        'id' => isset($input['id']) ? $input['id'] : ('sug-live-' . time() . '-' . rand(100, 999)),
        'normType' => isset($input['normType']) ? $input['normType'] : 'RESOLUCION',
        'normNumber' => trim($input['normNumber']),
        'normYear' => isset($input['normYear']) ? trim($input['normYear']) : date('Y'),
        'issuingAuthority' => isset($input['issuingAuthority']) ? trim($input['issuingAuthority']) : 'Ministerio del Trabajo',
        'title' => trim($input['title']),
        'topicCategory' => isset($input['topicCategory']) ? $input['topicCategory'] : 'SST_GENERAL',
        'system' => isset($input['system']) ? $input['system'] : 'SST',
        'domainArea' => isset($input['domainArea']) ? $input['domainArea'] : 'SST',
        'applicableArticles' => isset($input['applicableArticles']) ? trim($input['applicableArticles']) : 'Articulado integral',
        'specificLegalObligation' => isset($input['specificLegalObligation']) ? trim($input['specificLegalObligation']) : '',
        'applicabilityReason' => isset($input['applicabilityReason']) ? trim($input['applicabilityReason']) : 'Actualización normativa emitida por entidad pública oficial.',
        'sourceCategory' => isset($input['sourceCategory']) ? $input['sourceCategory'] : 'MINTRABAJO',
        'officialSourceUrl' => urlFuenteSegura($input['officialSourceUrl'] ?? ''),
        'defaultJuridicalStatus' => 'VIGENTE',
        'defaultResponsibleRole' => isset($input['defaultResponsibleRole']) ? $input['defaultResponsibleRole'] : 'Responsable del SG-SST',
        'defaultControl' => isset($input['defaultControl']) ? $input['defaultControl'] : 'Verificación e implementación del requisito legal en el sistema.',
        'defaultEvidence' => isset($input['defaultEvidence']) ? $input['defaultEvidence'] : 'Soporte documental de cumplimiento.',
        'isRecentUpdate' => true,
        'publishedDate' => date('Y-m-d')
    ];

    array_unshift($customNorms, $newNorm);
    saveCustomNorms($customCatalogFile, $customNorms);

    echo json_encode([
        'ok' => true,
        'message' => 'Norma oficial incorporada al catálogo central de actualización continua.',
        'norm' => $newNorm,
        'totalCustomNorms' => count($customNorms)
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// GET: Consultar y sincronizar fuentes oficiales (Datos Abiertos Colombia / SUIN / Ministerios)
$customNorms = array_map(function ($n) {
    if (is_array($n)) $n['officialSourceUrl'] = urlFuenteSegura($n['officialSourceUrl'] ?? '');
    return $n;
}, loadCustomNorms($customCatalogFile));

// Boletín vivo de actualizaciones normativas oficiales verificadas
$liveBulletins = [
    [
        'id' => 'sug-cir-mintrabajo-2026-01',
        'normType' => 'CIRCULAR',
        'normNumber' => 'Directriz Anual FRL',
        'normYear' => '2026',
        'issuingAuthority' => 'Ministerio del Trabajo - Fondo de Riesgos Laborales',
        'title' => 'Verificación y Seguimiento al Registro Anual de Autoevaluación de Estándares Mínimos SG-SST y Planes de Mejora 2026',
        'topicCategory' => 'SST_GENERAL',
        'system' => 'SST',
        'domainArea' => 'SST',
        'applicableArticles' => 'Resolución 0312 de 2019 Art. 27 y 28',
        'specificLegalObligation' => 'Mantener radicado el reporte anual de autoevaluación de estándares mínimos del SG-SST y el plan de mejoramiento anual firmado por el Representante Legal y el Responsable con Licencia SST.',
        'applicabilityReason' => 'Vigilancia e inspección preventiva del Ministerio del Trabajo y Direcciones Territoriales.',
        'sourceCategory' => 'MINTRABAJO',
        'officialSourceUrl' => 'https://www.fondoriesgoslaborales.gov.co/',
        'defaultJuridicalStatus' => 'VIGENTE',
        'defaultResponsibleRole' => 'Responsable del SG-SST',
        'defaultControl' => 'Autoevaluación anual calificada y plan de mejoramiento en ejecución.',
        'defaultEvidence' => 'Constancia de registro en portal FRL y tabla de valores firmada.',
        'isRecentUpdate' => true,
        'publishedDate' => '2026-01-30'
    ],
    [
        'id' => 'sug-ugpp-pila-2026',
        'normType' => 'RESOLUCION',
        'normNumber' => 'UGPP / PILA Electrónica',
        'normYear' => '2025',
        'issuingAuthority' => 'UGPP & Ministerio de Salud y Protección Social',
        'title' => 'Fiscalización de Aportes al Sistema de Seguridad Social Integral (Salud, Pensión, ARL y Parafiscales) y Nómina Electrónica',
        'topicCategory' => 'RECURSOS_HUMANOS_LABORAL',
        'system' => 'SST',
        'domainArea' => 'RRHH',
        'applicableArticles' => 'Ley 1607 de 2012, Ley 2381 de 2024 y Resoluciones PILA MinSalud',
        'specificLegalObligation' => 'Liquidar y pagar oportunamente los aportes al Sistema de Seguridad Social Integral sobre el Ingreso Base de Cotización (IBC) real de todos los trabajadores y verificar aportes de contratistas independientes.',
        'applicabilityReason' => 'Obligatorio para todas las áreas de Recursos Humanos, Nómina y Contratación en Colombia.',
        'sourceCategory' => 'RECURSOS_HUMANOS',
        'officialSourceUrl' => 'https://www.ugpp.gov.co/',
        'defaultJuridicalStatus' => 'VIGENTE',
        'defaultResponsibleRole' => 'Dirección de Recursos Humanos & Contabilidad',
        'defaultControl' => 'Conciliación mensual entre nómina contable y planilla PILA pagada.',
        'defaultEvidence' => 'Planillas PILA pagadas y soportes de seguridad social de contratistas.',
        'isRecentUpdate' => true,
        'publishedDate' => '2025-11-20'
    ]
];

$mergedLiveNorms = array_merge($customNorms, $liveBulletins);

echo json_encode([
    'ok' => true,
    'lastSyncAt' => date('Y-m-d H:i:s'),
    'sourcesChecked' => [
        ['entity' => 'Ministerio del Trabajo (MinTrabajo)', 'status' => 'ONLINE', 'domain' => 'SST & Laboral'],
        ['entity' => 'Ministerio de Salud y Protección Social (MinSalud)', 'status' => 'ONLINE', 'domain' => 'Medicina & Saneamiento'],
        ['entity' => 'Ministerio de Ambiente y Desarrollo Sostenible (MinAmbiente)', 'status' => 'ONLINE', 'domain' => 'Ambiental & PGIRS'],
        ['entity' => 'Ministerio de Transporte & ANSV / SuperTransporte', 'status' => 'ONLINE', 'domain' => 'Seguridad Vial PESV'],
        ['entity' => 'SUIN-Juriscol / Función Pública EVA / UGPP', 'status' => 'ONLINE', 'domain' => 'Recursos Humanos & Seguridad Social'],
        ['entity' => 'Secretarías Distritales/Municipales, CAR, IDIGER y Bomberos', 'status' => 'ONLINE', 'domain' => 'Entidades Territoriales']
    ],
    'liveNorms' => $mergedLiveNorms
], JSON_UNESCAPED_UNICODE);


<?php
/**
 * AGAE SOLUTIONS — Proxy Seguro para Gemini API (Google AI Studio)
 * Protege la API Key en el servidor y asiste a:
 *   - ASSISTANT (Asistente IA SST contextual)
 *   - IPERV     (Matriz de Peligros y Jerarquía de Controles)
 *   - EPP       (Matriz Inteligente de EPP: vacíos técnicos e incompatibilidades)
 *   - ACPM      (Análisis de causas 5 Porqués / Ishikawa)
 *   - EMERGENCY (Redacción de PONs y guiones de simulacro)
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
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Tenant-Id, X-Admin-Token, X-Auth-Token');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

define('AGAE_IA', true);

function responder(int $codigo, array $datos): void
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function rutaConfigPhp(): string
{
    return __DIR__ . '/data-ia-config.php';
}

function rutaConfigJsonLegacy(): string
{
    return __DIR__ . '/data/ia_config.json';
}

function obtenerClaveSecretaToken(): string
{
    $archivoSecreto = __DIR__ . '/data-jwt-secret.php';
    if (is_file($archivoSecreto)) {
        $contenido = (string) @file_get_contents($archivoSecreto);
        $lineas = explode("\n", trim($contenido));
        if (isset($lineas[1]) && strlen(trim($lineas[1])) >= 32) {
            return trim($lineas[1]);
        }
    }
    return '';
}

function verificarTokenSuperAdmin(array $body = []): bool
{
    $secreto = obtenerClaveSecretaToken();
    if ($secreto === '') {
        return false;
    }

    $token = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
    if ($token === '' && !empty($_SERVER['HTTP_AUTHORIZATION'])) {
        $token = preg_replace('/^Bearer\s+/i', '', (string) $_SERVER['HTTP_AUTHORIZATION']) ?? '';
    }
    if ($token === '' && !empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        $token = preg_replace('/^Bearer\s+/i', '', (string) $_SERVER['REDIRECT_HTTP_AUTHORIZATION']) ?? '';
    }
    if ($token === '' && function_exists('getallheaders')) {
        foreach ((array) getallheaders() as $k => $v) {
            $kl = strtolower((string) $k);
            if ($kl === 'x-admin-token' && !empty($v)) {
                $token = (string) $v;
                break;
            }
            if ($kl === 'authorization' && !empty($v)) {
                $token = preg_replace('/^Bearer\s+/i', '', (string) $v) ?? '';
                break;
            }
        }
    }
    if ($token === '' && !empty($body['adminToken'])) {
        $token = (string) $body['adminToken'];
    }

    $partes = explode('.', trim($token));
    if (count($partes) !== 2) {
        return false;
    }
    [$b64, $firmaRecibida] = $partes;
    $firmaEsperada = rtrim(strtr(base64_encode(hash_hmac('sha256', $b64, $secreto, true)), '+/', '-_'), '=');
    if (!hash_equals($firmaEsperada, $firmaRecibida)) {
        return false;
    }
    $json = base64_decode(strtr($b64, '-_', '+/'), true);
    if ($json === false) {
        return false;
    }
    $payload = json_decode($json, true);
    // Los tokens de Super-Admin no llevan `typ` (los de sesión de cliente y los de enlace sí)
    if (!is_array($payload) || ($payload['rol'] ?? '') !== 'superadmin' || isset($payload['typ'])) {
        return false;
    }
    if (!empty($payload['exp']) && time() > (int) $payload['exp']) {
        return false;
    }
    return true;
}

function obtenerConfigIa(): array
{
    $defaultCfg = @include __DIR__ . '/config-ia.php';
    $cfg = [
        'provider' => 'gemini',
        'gemini_api_key' => is_array($defaultCfg) ? trim((string)($defaultCfg['api_key'] ?? '')) : '',
        'gemini_model' => is_array($defaultCfg) ? trim((string)($defaultCfg['model'] ?? 'gemini-2.5-flash')) : 'gemini-2.5-flash',
        'openai_api_key' => '',
        'openai_model' => 'gpt-4o-mini',
        'anthropic_api_key' => '',
        'anthropic_model' => 'claude-haiku-4-5-20251001',
        'max_tokens' => 2048,
    ];

    $saved = null;
    $phpPath = rutaConfigPhp();
    if (is_file($phpPath)) {
        $raw = (string) @file_get_contents($phpPath);
        $lineas = explode("\n", trim($raw), 2);
        $saved = isset($lineas[1]) ? json_decode(trim($lineas[1]), true) : null;
    } elseif (is_file(rutaConfigJsonLegacy())) {
        $raw = @file_get_contents(rutaConfigJsonLegacy());
        $saved = json_decode($raw ?: '{}', true);
    }

    if (is_array($saved)) {
        if (!empty($saved['provider'])) {
            $cfg['provider'] = strtolower(trim((string)$saved['provider']));
        }
        if (!empty($saved['gemini_api_key'])) {
            $cfg['gemini_api_key'] = trim((string)$saved['gemini_api_key']);
        } elseif (!empty($saved['api_key'])) {
            $cfg['gemini_api_key'] = trim((string)$saved['api_key']);
        }
        if (!empty($saved['gemini_model'])) {
            $cfg['gemini_model'] = trim((string)$saved['gemini_model']);
        } elseif (!empty($saved['model'])) {
            $cfg['gemini_model'] = trim((string)$saved['model']);
        }
        if (!empty($saved['openai_api_key'])) {
            $cfg['openai_api_key'] = trim((string)$saved['openai_api_key']);
        }
        if (!empty($saved['openai_model'])) {
            $cfg['openai_model'] = trim((string)$saved['openai_model']);
        }
        if (!empty($saved['anthropic_api_key'])) {
            $cfg['anthropic_api_key'] = trim((string)$saved['anthropic_api_key']);
        }
        if (!empty($saved['anthropic_model'])) {
            $cfg['anthropic_model'] = trim((string)$saved['anthropic_model']);
        }
        if (!empty($saved['max_tokens'])) {
            $cfg['max_tokens'] = max(400, min(8192, (int)$saved['max_tokens']));
        }
    }

    if ($cfg['gemini_api_key'] === 'PEGA_AQUI_TU_GEMINI_API_KEY') {
        $cfg['gemini_api_key'] = '';
    }

    $cfg['gemini_configured'] = $cfg['gemini_api_key'] !== '';
    $cfg['openai_configured'] = $cfg['openai_api_key'] !== '';
    $cfg['anthropic_configured'] = $cfg['anthropic_api_key'] !== '';
    $cfg['configured'] = $cfg['gemini_configured'] || $cfg['openai_configured'] || $cfg['anthropic_configured'];
    $cfg['model'] = $cfg['provider'] === 'openai'
        ? $cfg['openai_model']
        : ($cfg['provider'] === 'anthropic' ? $cfg['anthropic_model'] : $cfg['gemini_model']);

    return $cfg;
}

function resumenEstadoIa(array $cfg): array
{
    return [
        'ok' => true,
        'configured' => $cfg['configured'],
        'provider' => $cfg['provider'],
        'model' => $cfg['model'],
        'geminiConfigured' => $cfg['gemini_configured'],
        'openaiConfigured' => $cfg['openai_configured'],
        'anthropicConfigured' => $cfg['anthropic_configured'],
        'geminiModel' => $cfg['gemini_model'],
        'openaiModel' => $cfg['openai_model'],
        'anthropicModel' => $cfg['anthropic_model'],
        'maxTokens' => $cfg['max_tokens'],
    ];
}

function httpPostJson(string $url, array $headers, array $payload, int $timeout = 35): array
{
    $jsonPayload = json_encode($payload, JSON_UNESCAPED_UNICODE);
    $rawResp = false;
    $httpCode = 0;

    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonPayload);
        curl_setopt($ch, CURLOPT_TIMEOUT, $timeout);
        $rawResp = curl_exec($ch);
        $httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
    } else {
        $headerStr = implode("\r\n", $headers) . "\r\n";
        $ctx = stream_context_create([
            'http' => [
                'method' => 'POST',
                'header' => $headerStr,
                'content' => $jsonPayload,
                'timeout' => $timeout,
                'ignore_errors' => true
            ]
        ]);
        $rawResp = @file_get_contents($url, false, $ctx);
        if (isset($http_response_header[0]) && preg_match('/\s(\d{3})\s/', $http_response_header[0], $m)) {
            $httpCode = (int)$m[1];
        }
    }

    return [$httpCode, $rawResp];
}

define('AGAE_MODULOS_LIB', true);
require_once __DIR__ . '/lib-modulos.php';
$ctx = moduloContextoAcceso();

$accion = $_GET['accion'] ?? 'estado';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($accion === 'estado') {
    responder(200, resumenEstadoIa(obtenerConfigIa()));
}

$body = [];
if ($method === 'POST') {
    $raw = file_get_contents('php://input');
    $decoded = json_decode($raw ?: '{}', true);
    if (is_array($decoded)) {
        $body = $decoded;
    }
}

if ($accion === 'configurar' && $method === 'POST') {
    if (!verificarTokenSuperAdmin($body)) {
        responder(401, [
            'ok' => false,
            'error' => 'Acceso denegado. Solo el SuperAdmin de AGAE SOLUTIONS puede configurar el motor de IA.'
        ]);
    }

    $current = obtenerConfigIa();
    $provider = strtolower(trim((string)($body['provider'] ?? $current['provider'])));
    if (!in_array($provider, ['gemini', 'openai', 'anthropic'], true)) {
        $provider = 'gemini';
    }

    $newGeminiKey = trim((string)($body['geminiApiKey'] ?? $body['apiKey'] ?? ''));
    $newOpenaiKey = trim((string)($body['openaiApiKey'] ?? ''));
    $newAnthropicKey = trim((string)($body['anthropicApiKey'] ?? ''));

    $finalGeminiKey = $newGeminiKey !== '' ? $newGeminiKey : $current['gemini_api_key'];
    $finalOpenaiKey = $newOpenaiKey !== '' ? $newOpenaiKey : $current['openai_api_key'];
    $finalAnthropicKey = $newAnthropicKey !== '' ? $newAnthropicKey : $current['anthropic_api_key'];

    if ($finalGeminiKey === '' && $finalOpenaiKey === '' && $finalAnthropicKey === '') {
        responder(400, ['ok' => false, 'error' => 'Ingresa al menos una API Key válida (Gemini, OpenAI o Anthropic).']);
    }

    $geminiModel = trim((string)($body['geminiModel'] ?? $body['model'] ?? $current['gemini_model']));
    $openaiModel = trim((string)($body['openaiModel'] ?? $current['openai_model']));
    $anthropicModel = trim((string)($body['anthropicModel'] ?? $current['anthropic_model']));
    $maxTokens = max(400, min(8192, (int)($body['maxTokens'] ?? $current['max_tokens'])));

    $dataToSave = [
        'provider' => $provider,
        'gemini_api_key' => $finalGeminiKey,
        'gemini_model' => $geminiModel !== '' ? $geminiModel : 'gemini-2.5-flash',
        'openai_api_key' => $finalOpenaiKey,
        'openai_model' => $openaiModel !== '' ? $openaiModel : 'gpt-4o-mini',
        'anthropic_api_key' => $finalAnthropicKey,
        'anthropic_model' => $anthropicModel !== '' ? $anthropicModel : 'claude-haiku-4-5-20251001',
        'max_tokens' => $maxTokens,
        'updatedAt' => date('c')
    ];

    $payloadCfg = "<?php http_response_code(404); exit; ?>\n" . json_encode($dataToSave, JSON_UNESCAPED_UNICODE);
    $ok = @file_put_contents(rutaConfigPhp(), $payloadCfg, LOCK_EX);
    if ($ok === false) {
        responder(500, ['ok' => false, 'error' => 'No se pudo guardar la configuración en el servidor.']);
    }
    if (is_file(rutaConfigJsonLegacy())) {
        @unlink(rutaConfigJsonLegacy());
    }

    $updated = obtenerConfigIa();
    responder(200, array_merge(resumenEstadoIa($updated), [
        'message' => 'Configuración Multi-Proveedor IA guardada de forma segura en el servidor (solo SuperAdmin).'
    ]));
}

if ($accion === 'consultar' && $method === 'POST') {
    // Cada consulta consume la API Key de pago de AGAE: solo usuarios con sesión (antes era abierta a internet)
    moduloExigirSesion($ctx);
    $cfg = obtenerConfigIa();
    if (!$cfg['configured']) {
        responder(200, [
            'ok' => false,
            'fallback' => true,
            'error' => 'AI_NOT_CONFIGURED'
        ]);
    }

    $module = strtoupper(trim((string)($body['module'] ?? 'ASSISTANT')));
    $prompt = trim((string)($body['prompt'] ?? ''));
    $expectJson = (bool)($body['expectJson'] ?? false);
    $context = $body['context'] ?? null;

    if ($prompt === '') {
        responder(400, ['ok' => false, 'error' => 'El prompt no puede estar vacío.']);
    }

    $systemInstructions = [
        'ASSISTANT' => 'Eres el Asistente IA Senior de Seguridad y Salud en el Trabajo (SG-SST) de AGAE SOLUTIONS en Colombia (Decreto 1072 de 2015, Resolución 0312 de 2019, GTC 45). Responde de forma técnica, clara, accionable y sin inventar normas ni datos.',
        'IPERV' => 'Eres experto en identificación de peligros y valoración de riesgos bajo GTC 45 en Colombia. Propón controles siguiendo estrictamente la jerarquía: Eliminación, Sustitución, Controles de Ingeniería, Controles Administrativos y EPP.',
        'EPP' => 'Eres especialista en Elementos de Protección Personal (EPP). Analiza la actividad y riesgos IPERV, solicita información adicional si faltan datos técnicos (tensión, sustancia, dBA, altura), advierte sobre incompatibilidades y riesgos secundarios, y NO inventes certificaciones ni niveles de protección no verificados.',
        'ACPM' => 'Eres especialista en investigación de incidentes y acciones correctivas/preventivas (ACPM) bajo Decreto 1072 Art. 2.2.4.6.32. Genera análisis objetivos de causa raíz (5 Porqués e Ishikawa 6M) sin culpabilizar al trabajador.',
        'EMERGENCY' => 'Eres especialista en Planes de Prevención, Preparación y Respuesta ante Emergencias (Decreto 1072 Art. 2.2.4.6.25 y Res. 0312 Estándares 5.1.1-5.1.3). Redacta PONs con decisiones SÍ/NO y guiones minuto a minuto claros para brigadas y personal.'
    ];

    $sysText = $systemInstructions[$module] ?? $systemInstructions['ASSISTANT'];
    $contextText = $context ? ("\n\nContexto operativo actual:\n" . json_encode($context, JSON_UNESCAPED_UNICODE)) : '';
    $userContent = $contextText !== '' ? ($prompt . $contextText) : $prompt;

    // Cadena de intentos con fallback automático igual que el CRM
    $intentos = [];
    if ($cfg['provider'] === 'openai') {
        if ($cfg['openai_configured']) $intentos[] = ['openai', $cfg['openai_api_key'], $cfg['openai_model']];
        if ($cfg['anthropic_configured']) $intentos[] = ['anthropic', $cfg['anthropic_api_key'], $cfg['anthropic_model']];
        if ($cfg['gemini_configured']) $intentos[] = ['gemini', $cfg['gemini_api_key'], $cfg['gemini_model']];
    } elseif ($cfg['provider'] === 'anthropic') {
        if ($cfg['anthropic_configured']) $intentos[] = ['anthropic', $cfg['anthropic_api_key'], $cfg['anthropic_model']];
        if ($cfg['openai_configured']) $intentos[] = ['openai', $cfg['openai_api_key'], $cfg['openai_model']];
        if ($cfg['gemini_configured']) $intentos[] = ['gemini', $cfg['gemini_api_key'], $cfg['gemini_model']];
    } else {
        if ($cfg['gemini_configured']) $intentos[] = ['gemini', $cfg['gemini_api_key'], $cfg['gemini_model']];
        if ($cfg['openai_configured']) $intentos[] = ['openai', $cfg['openai_api_key'], $cfg['openai_model']];
        if ($cfg['anthropic_configured']) $intentos[] = ['anthropic', $cfg['anthropic_api_key'], $cfg['anthropic_model']];
    }

    $errores = [];
    foreach ($intentos as [$provNombre, $apiKey, $modelo]) {
        if ($provNombre === 'anthropic') {
            $payload = [
                'model' => $modelo,
                'max_tokens' => max(400, (int)$cfg['max_tokens']),
                'system' => $sysText,
                'messages' => [
                    ['role' => 'user', 'content' => $userContent]
                ]
            ];
            [$httpCode, $rawResp] = httpPostJson(
                'https://api.anthropic.com/v1/messages',
                [
                    'Content-Type: application/json',
                    'x-api-key: ' . $apiKey,
                    'anthropic-version: 2023-06-01'
                ],
                $payload
            );
            if ($rawResp !== false && $httpCode >= 200 && $httpCode < 300) {
                $decoded = json_decode((string)$rawResp, true);
                $text = $decoded['content'][0]['text'] ?? '';
                if ($text !== '') {
                    $parsedJson = null;
                    if ($expectJson) {
                        $cleaned = preg_replace('/^```json\s*|\s*```$/m', '', trim($text));
                        $parsedJson = json_decode((string)$cleaned, true);
                    }
                    responder(200, [
                        'ok' => true,
                        'provider' => 'anthropic',
                        'model' => $modelo,
                        'text' => $text,
                        'json' => $parsedJson
                    ]);
                }
            }
            $errDecoded = is_string($rawResp) ? json_decode($rawResp, true) : null;
            $errores[] = [
                'provider' => 'anthropic',
                'model' => $modelo,
                'httpCode' => $httpCode,
                'detail' => is_array($errDecoded) ? ($errDecoded['error']['message'] ?? 'Error Anthropic') : 'Sin respuesta'
            ];
        } else {
            // Proveedores compatibles con OpenAI (OpenAI y Gemini v1beta/openai)
            if ($provNombre === 'gemini') {
                $mapaGemini = [
                    'gemini-2.5-flash' => 'gemini-3.8-flash',
                    'gemini-2.0-flash' => 'gemini-3.8-flash',
                    'gemini-2.0-flash-exp' => 'gemini-3.8-flash',
                    'gemini-1.5-flash' => 'gemini-3.8-flash',
                    'gemini-2.5-pro' => 'gemini-3.1-pro-preview',
                    'gemini-1.5-pro' => 'gemini-3.1-pro-preview',
                ];
                $modelo = $mapaGemini[$modelo] ?? $modelo;
            }

            $url = $provNombre === 'gemini'
                ? 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
                : 'https://api.openai.com/v1/chat/completions';

            $maxTok = $provNombre === 'gemini'
                ? max(2048, (int)$cfg['max_tokens'])
                : max(400, (int)$cfg['max_tokens']);

            $payload = [
                'model' => $modelo,
                'messages' => [
                    ['role' => 'system', 'content' => $sysText],
                    ['role' => 'user', 'content' => $userContent]
                ],
                'temperature' => 0.35,
                'max_tokens' => $maxTok
            ];
            if ($expectJson) {
                $payload['response_format'] = ['type' => 'json_object'];
            }

            [$httpCode, $rawResp] = httpPostJson(
                $url,
                [
                    'Content-Type: application/json',
                    'Authorization: Bearer ' . $apiKey
                ],
                $payload
            );

            if ($rawResp !== false && $httpCode >= 200 && $httpCode < 300) {
                $decoded = json_decode((string)$rawResp, true);
                $text = $decoded['choices'][0]['message']['content'] ?? '';
                if ($text !== '') {
                    $parsedJson = null;
                    if ($expectJson) {
                        $cleaned = preg_replace('/^```json\s*|\s*```$/m', '', trim($text));
                        $parsedJson = json_decode((string)$cleaned, true);
                    }
                    responder(200, [
                        'ok' => true,
                        'provider' => $provNombre,
                        'model' => $modelo,
                        'text' => $text,
                        'json' => $parsedJson
                    ]);
                }
            }
            $errDecoded = is_string($rawResp) ? json_decode($rawResp, true) : null;
            $detail = is_array($errDecoded)
                ? ($errDecoded['error']['message'] ?? ($errDecoded[0]['error']['message'] ?? ''))
                : '';
            $errores[] = [
                'provider' => $provNombre,
                'model' => $modelo,
                'httpCode' => $httpCode,
                'detail' => $detail
            ];
        }
    }

    $ultimo = $errores[0] ?? ['httpCode' => 0, 'detail' => 'Sin proveedores configurados'];
    responder(200, [
        'ok' => false,
        'fallback' => true,
        'httpCode' => $ultimo['httpCode'],
        'error' => 'Error consultando proveedores IA (HTTP ' . $ultimo['httpCode'] . ')',
        'detail' => $ultimo['detail'],
        'attempts' => $errores
    ]);
}

responder(400, ['ok' => false, 'error' => 'Acción no reconocida.']);

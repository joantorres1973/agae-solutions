<?php
/**
 * API de Configuración de Precios del Software (AGAE Solutions)
 * Permite al Super-Admin actualizar los precios mensuales y anuales de los planes
 * desde el panel /admin, reflejándose automáticamente en la landing, cotizador y Wompi.
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Token, X-Admin-Token');
header('Cache-Control: no-store, no-cache, must-revalidate');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

define('AGAE_AUTH_LIB', true);
require_once __DIR__ . '/lib-auth-sesion.php';

$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0755, true);
}
$pricingFile = $dataDir . '/precios_software.json';

function preciosPorDefecto(): array
{
    return [
        'microMensual' => 278900,
        'microAnual' => 3010200,
        'pymeMensual' => 398900,
        'pymeAnual' => 4308120,
        'empresarialMensual' => 598900,
        'empresarialAnual' => 6468120,
        'granEmpresaMensual' => 750000,
        'integralMicroMensual' => 1100000,
        'integralMicroAnual' => 11880000,
        'integralPymeMensual' => 2200000,
        'integralPymeAnual' => 23760000,
        'annualDiscountPercent' => 10,
        'updatedAt' => null
    ];
}

function leerPreciosGuardados(string $file): array
{
    $defaults = preciosPorDefecto();
    if (!file_exists($file)) {
        return $defaults;
    }
    $raw = @file_get_contents($file);
    $decoded = @json_decode((string) $raw, true);
    if (!is_array($decoded)) {
        return $defaults;
    }
    foreach ($defaults as $k => $v) {
        if ($k === 'updatedAt') {
            $defaults[$k] = $decoded[$k] ?? null;
            continue;
        }
        if (isset($decoded[$k]) && is_numeric($decoded[$k]) && (int) $decoded[$k] > 0) {
            $defaults[$k] = (int) $decoded[$k];
        }
    }
    return $defaults;
}

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($metodo === 'GET') {
    echo json_encode([
        'ok' => true,
        'precios' => leerPreciosGuardados($pricingFile)
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($metodo === 'POST') {
    if (!adminPeticionValida()) {
        http_response_code(403);
        echo json_encode([
            'ok' => false,
            'error' => 'Solo el Super-Admin puede modificar los precios del software.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $input = json_decode((string) file_get_contents('php://input'), true);
    if (!is_array($input)) {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'Cuerpo JSON inválido.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $payload = is_array($input['precios'] ?? null) ? $input['precios'] : $input;
    $actuales = leerPreciosGuardados($pricingFile);

    $camposNumericos = [
        'microMensual',
        'microAnual',
        'pymeMensual',
        'pymeAnual',
        'empresarialMensual',
        'empresarialAnual',
        'granEmpresaMensual',
        'integralMicroMensual',
        'integralMicroAnual',
        'integralPymeMensual',
        'integralPymeAnual',
        'annualDiscountPercent'
    ];

    foreach ($camposNumericos as $campo) {
        if (array_key_exists($campo, $payload)) {
            $val = (int) $payload[$campo];
            if ($campo === 'annualDiscountPercent') {
                if ($val < 0 || $val > 50) {
                    http_response_code(422);
                    echo json_encode(['ok' => false, 'error' => 'El descuento anual debe estar entre 0% y 50%.'], JSON_UNESCAPED_UNICODE);
                    exit;
                }
                $actuales[$campo] = $val;
            } else {
                if ($val <= 0) {
                    http_response_code(422);
                    echo json_encode(['ok' => false, 'error' => "El valor de $campo debe ser mayor a 0."], JSON_UNESCAPED_UNICODE);
                    exit;
                }
                $actuales[$campo] = $val;
            }
        }
    }

    $actuales['updatedAt'] = gmdate('Y-m-d H:i:s');

    if (@file_put_contents($pricingFile, json_encode($actuales, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX) === false) {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'No se pudieron guardar los precios en el servidor.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    echo json_encode([
        'ok' => true,
        'precios' => $actuales
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

http_response_code(405);
echo json_encode(['ok' => false, 'error' => 'Método no permitido.'], JSON_UNESCAPED_UNICODE);

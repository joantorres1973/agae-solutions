<?php
/**
 * AGAE SOLUTIONS — Pasarela de Pagos en Línea con Wompi (Bancolombia)
 *
 * Soporta:
 *   1. Generación de firma criptográfica SHA-256 de integridad oficial de Wompi:
 *      hash('sha256', $referencia . $montoEnCentavos . 'COP' . $secretoIntegridad)
 *   2. Integración con Wompi Widget (https://checkout.wompi.co/widget.js) y Web Checkout (https://checkout.wompi.co/p/)
 *   3. Verificación directa contra la API de Wompi (Sandbox y Producción)
 *   4. Recepción de Webhooks de eventos de Wompi (transaction.updated) para activar/desbloquear cuentas automáticamente
 *   5. Panel de configuración en Super-Admin para pegar las llaves de Wompi (pub_prod_..., prod_integrity_..., prod_events_...)
 *      sin necesidad de modificar código cuando la cuenta de Wompi esté lista.
 */
declare(strict_types=1);

@ini_set('memory_limit', '256M');
@ini_set('max_execution_time', '60');

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('X-Content-Type-Options: nosniff');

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
    header('Access-Control-Allow-Origin: *');
}
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Admin-Token, X-Event-Checksum');

if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(200);
    exit;
}

function responderWompi(int $codigo, array $datos): void
{
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

function normalizarNitWompi(string $nitRaw): string
{
    $limpio = preg_replace('/^admin\./i', '', trim($nitRaw)) ?? '';
    $sinDv = explode('-', $limpio)[0] ?? $limpio;
    $soloDigitos = preg_replace('/[^0-9]/', '', $sinDv) ?? '';
    if ($soloDigitos !== '') {
        return strlen($soloDigitos) > 9 ? substr($soloDigitos, 0, 9) : $soloDigitos;
    }
    return strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $limpio) ?? '');
}

function obtenerEntradaJsonWompi(): array
{
    static $cache = null;
    if ($cache !== null) {
        return $cache;
    }
    $raw = (string) file_get_contents('php://input');
    $decoded = json_decode($raw, true);
    $cache = is_array($decoded) ? $decoded : [];
    return $cache;
}

function obtenerClaveSecretaTokenWompi(): string
{
    $archivoSecreto = __DIR__ . '/data-jwt-secret.php';
    if (is_file($archivoSecreto)) {
        $contenido = (string) @file_get_contents($archivoSecreto);
        $lineas = explode("\n", trim($contenido));
        if (isset($lineas[1]) && strlen(trim($lineas[1])) >= 32) {
            return trim($lineas[1]);
        }
    }
    $nuevoSecreto = bin2hex(random_bytes(32));
    @file_put_contents($archivoSecreto, "<?php http_response_code(404); exit; ?>\n" . $nuevoSecreto);
    return $nuevoSecreto;
}

function verificarTokenAdminWompi(): bool
{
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
    if ($token === '') {
        $input = obtenerEntradaJsonWompi();
        if (!empty($input['adminToken'])) {
            $token = (string) $input['adminToken'];
        } elseif (!empty($_GET['adminToken'])) {
            $token = (string) $_GET['adminToken'];
        }
    }
    $partes = explode('.', trim($token));
    if (count($partes) !== 2) return false;
    [$b64, $firmaRecibida] = $partes;
    $firmaEsperada = rtrim(strtr(base64_encode(hash_hmac('sha256', $b64, obtenerClaveSecretaTokenWompi(), true)), '+/', '-_'), '=');
    if (!hash_equals($firmaEsperada, $firmaRecibida)) return false;
    $json = base64_decode(strtr($b64, '-_', '+/'), true);
    if ($json === false) return false;
    $payload = json_decode($json, true);
    // Los tokens de Super-Admin no llevan `typ` (los de sesión de cliente y los de enlace sí)
    if (!is_array($payload) || ($payload['rol'] ?? '') !== 'superadmin' || isset($payload['typ'])) return false;
    if (!empty($payload['exp']) && time() > (int) $payload['exp']) return false;
    return true;
}

/**
 * Consulta una transacción directamente en la API de Wompi. Es la ÚNICA fuente válida para dar un pago
 * por aprobado (el navegador puede enviar cualquier estado). Devuelve `data` de Wompi o null.
 */
function consultarTransaccionWompi(array $w, string $transactionId): ?array
{
    if ($transactionId === '' || !$w['tieneLlavesReales']) return null;
    $baseUrl = ($w['modo'] === 'PRODUCCION' || str_starts_with($w['publicKey'], 'pub_prod_'))
        ? 'https://production.wompi.co/v1/transactions/'
        : 'https://sandbox.wompi.co/v1/transactions/';
    $ctx = stream_context_create([
        'http' => [
            'method' => 'GET',
            'timeout' => 10,
            'ignore_errors' => true,
            'header' => "Accept: application/json\r\n"
        ]
    ]);
    $respRaw = @file_get_contents($baseUrl . rawurlencode($transactionId), false, $ctx);
    if ($respRaw === false) return null;
    $respJson = json_decode($respRaw, true);
    return is_array($respJson['data'] ?? null) ? $respJson['data'] : null;
}

/**
 * NIT de una referencia generada por ESTE servidor (AGAE-<nit>-<fecha>-<sufijo>). Wompi solo acepta la
 * referencia con la firma de integridad que calcula el servidor, así que una transacción APROBADA por Wompi
 * con esta referencia es confiable. El NIT nunca se toma del navegador ni de customer_data.
 */
function nitDeReferenciaWompi(string $reference): string
{
    if (preg_match('/^AGAE-([A-Za-z0-9]+)-\d{14}-[A-F0-9]{6}$/', $reference, $m) && $m[1] !== 'SINNIT') {
        return normalizarNitWompi($m[1]);
    }
    return '';
}

function leerConfigSuperAdminWompi(): array
{
    $ruta = __DIR__ . '/data-superadmin-config.php';
    if (is_file($ruta)) {
        $texto = (string) @file_get_contents($ruta);
        $pos = strpos($texto, '{');
        if ($pos !== false) {
            $datos = json_decode(substr($texto, $pos), true);
            if (is_array($datos)) {
                return $datos;
            }
        }
    }
    return [
        'usuariosPermitidos' => ['superadmin', 'admin', 'ing.alejatorres@gmail.com'],
        'systemResetEpoch' => '2026-10-30-clean-v1',
        'updatedAt' => date('c')
    ];
}

if (!defined('AGAE_AUTH_LIB')) {
    define('AGAE_AUTH_LIB', true);
}
require_once __DIR__ . '/lib-auth-sesion.php'; // superAdminConfigBloquear / superAdminConfigGuardarSeguro

function guardarConfigSuperAdminWompi(array $config): void
{
    if (function_exists('superAdminConfigGuardarSeguro')) {
        superAdminConfigGuardarSeguro($config);
        return;
    }
    $ruta = __DIR__ . '/data-superadmin-config.php';
    $lockPath = __DIR__ . '/data-superadmin-config.lock';
    $fh = @fopen($lockPath, 'c+');
    if ($fh !== false) @flock($fh, LOCK_EX);
    try {
        $config['updatedAt'] = date('c');
        $contenido = "<?php http_response_code(404); exit; ?>\n" .
            json_encode($config, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT | JSON_INVALID_UTF8_SUBSTITUTE);
        @file_put_contents($ruta, $contenido);
    } finally {
        if ($fh !== false) { @flock($fh, LOCK_UN); @fclose($fh); }
    }
}

function leerUsuariosClientesWompi(): array
{
    $ruta = __DIR__ . '/data-usuarios-clientes.php';
    if (!is_file($ruta)) return [];
    $texto = (string) @file_get_contents($ruta);
    $pos = strpos($texto, '{');
    if ($pos === false) return [];
    $datos = json_decode(substr($texto, $pos), true);
    return is_array($datos['usuarios'] ?? null) ? $datos['usuarios'] : [];
}

function guardarUsuariosClientesWompi(array $usuarios): void
{
    $ruta = __DIR__ . '/data-usuarios-clientes.php';
    $contenido = "<?php http_response_code(404); exit; ?>\n" . json_encode(
        ['usuarios' => array_values($usuarios)],
        JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT
    );
    @file_put_contents($ruta, $contenido);
}

function calcularFechaLimiteCincoDiasHabiles(string $fechaInicioYmd): string
{
    $ts = strtotime($fechaInicioYmd ?: date('Y-m-d'));
    if ($ts === false) $ts = time();
    $cursor = new DateTimeImmutable(date('Y-m-d', $ts));
    $agregados = 0;
    while ($agregados < 5) {
        $cursor = $cursor->modify('+1 day');
        $dow = (int) $cursor->format('N');
        if ($dow >= 1 && $dow <= 5) {
            $agregados++;
        }
    }
    return $cursor->format('Y-m-d');
}

function obtenerConfigWompiActual(array $cfg): array
{
    $w = is_array($cfg['wompiConfig'] ?? null) ? $cfg['wompiConfig'] : [];
    $publicKey = trim((string) ($w['publicKey'] ?? ''));
    $privateKey = trim((string) ($w['privateKey'] ?? ''));
    $integritySecret = trim((string) ($w['integritySecret'] ?? ''));
    $eventsSecret = trim((string) ($w['eventsSecret'] ?? ''));
    $modo = strtoupper(trim((string) ($w['modo'] ?? 'SIMULADO')));
    if (!in_array($modo, ['SIMULADO', 'SANDBOX', 'PRODUCCION'], true)) {
        $modo = 'SIMULADO';
    }

    // Si tiene llaves configuradas y modo es SANDBOX o PRODUCCION, verificar consistencia
    $tieneLlavesReales = ($publicKey !== '' && $integritySecret !== '');

    return [
        'activo' => isset($w['activo']) ? (bool) $w['activo'] : true,
        'modo' => $modo,
        'comercioNombre' => trim((string) ($w['comercioNombre'] ?? 'AGAE SOLUTIONS S.A.S.')),
        'publicKey' => $publicKey,
        'privateKey' => $privateKey,
        'integritySecret' => $integritySecret,
        'eventsSecret' => $eventsSecret,
        'tieneLlavesReales' => $tieneLlavesReales,
        'actualizado' => (string) ($w['actualizado'] ?? '')
    ];
}

/**
 * Marca la empresa como AL_DIA en su control de pago y levanta cualquier bloqueo por mora
 */
function activarCuentaPorPagoExitoso(string $nitKey, array &$cfg, array $datosTransaccion): void
{
    if ($nitKey === '') return;

    if (!is_array($cfg['controlPagos'] ?? null)) $cfg['controlPagos'] = [];
    if (!is_array($cfg['empresasBloqueadas'] ?? null)) $cfg['empresasBloqueadas'] = [];

    $hoy = date('Y-m-d');
    $cfg['controlPagos'][$nitKey] = [
        'estadoPago' => 'AL_DIA',
        'fechaInicioCobro' => $hoy,
        'fechaLimitePago' => calcularFechaLimiteCincoDiasHabiles($hoy),
        'ultimoPagoReferencia' => (string) ($datosTransaccion['reference'] ?? ''),
        'ultimoPagoMontoCop' => (int) ($datosTransaccion['amountCop'] ?? 0),
        'ultimoPagoMetodo' => (string) ($datosTransaccion['paymentMethod'] ?? 'WOMPI_ONLINE'),
        'ultimoPagoFecha' => date('c'),
        'actualizado' => date('c')
    ];

    // Desbloquear la empresa si estaba bloqueada por mora o suspensión
    unset($cfg['empresasBloqueadas'][$nitKey]);

    // Actualizar usuario en data-usuarios-clientes.php
    $usuarios = leerUsuariosClientesWompi();
    $modificado = false;
    foreach ($usuarios as &$u) {
        $uNit = normalizarNitWompi((string) ($u['nit'] ?? ($u['usuario'] ?? '')));
        if ($uNit === $nitKey) {
            $u['activo'] = true;
            $u['motivoBloqueo'] = '';
            $u['bloqueoAutomaticoPago'] = false;
            $u['estadoPago'] = 'AL_DIA';
            $u['actualizado'] = date('c');
            $modificado = true;
        }
    }
    unset($u);
    if ($modificado) {
        guardarUsuariosClientesWompi($usuarios);
    }
}

define('AGAE_PRECIOS_LIB', true);
require_once __DIR__ . '/lib-precios.php';

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$accion = trim((string) ($_GET['accion'] ?? ''));

if ($accion === '' && $metodo === 'POST') {
    $input = obtenerEntradaJsonWompi();
    $accion = trim((string) ($input['accion'] ?? ''));
    // Si viene un evento directo de Wompi Webhook (tiene 'event' y 'data')
    if ($accion === '' && !empty($input['event']) && is_array($input['data'] ?? null)) {
        $accion = 'webhook';
    }
}

// ============================================================================
// 1. CONSULTAR CONFIGURACIÓN PÚBLICA DE WOMPI (Sin exponer llaves secretas)
// ============================================================================
if ($accion === 'config_publica') {
    $cfg = leerConfigSuperAdminWompi();
    $w = obtenerConfigWompiActual($cfg);

    responderWompi(200, [
        'ok' => true,
        'activo' => $w['activo'],
        'modo' => $w['tieneLlavesReales'] ? $w['modo'] : 'SIMULADO',
        'modoConfigurado' => $w['modo'],
        'tieneLlavesReales' => $w['tieneLlavesReales'],
        'publicKey' => $w['publicKey'],
        'comercioNombre' => $w['comercioNombre'],
        'moneda' => 'COP',
        'metodosHabilitados' => [
            'CARD',
            'PSE',
            'NEQUI',
            'BANCOLOMBIA_TRANSFER',
            'DAVIPLATA'
        ]
    ]);
}

// ============================================================================
// 2. CREAR TRANSACCIÓN Y FIRMA SHA-256 DE INTEGRIDAD PARA WOMPI
// ============================================================================
if ($accion === 'crear_transaccion' && $metodo === 'POST') {
    $entrada = obtenerEntradaJsonWompi();
    superAdminConfigBloquear(); // leer → modificar → guardar sin choques
    $cfg = leerConfigSuperAdminWompi();
    $w = obtenerConfigWompiActual($cfg);

    $nitRaw = trim((string) ($entrada['nit'] ?? ''));
    $nitKey = normalizarNitWompi($nitRaw) ?: 'SINNIT';
    $empresa = trim((string) ($entrada['empresa'] ?? 'Empresa Cliente'));
    $email = strtolower(trim((string) ($entrada['email'] ?? 'cliente@empresa.com')));
    $nombre = trim((string) ($entrada['nombre'] ?? 'Representante Legal'));
    $telefono = preg_replace('/[^0-9]/', '', (string) ($entrada['telefono'] ?? '')) ?: '3000000000';
    $ciudad = trim((string) ($entrada['ciudad'] ?? 'Bogotá D.C.'));
    $ciclo = strtoupper(trim((string) ($entrada['ciclo'] ?? 'MENSUAL')));
    $modalidad = trim((string) ($entrada['modalidad'] ?? 'SOFTWARE_PURO'));
    $origenPago = trim((string) ($entrada['origen'] ?? 'CHECKOUT'));
    $modulos = is_array($entrada['modulos'] ?? null) ? $entrada['modulos'] : ['SST'];

    // SEGURIDAD: el monto lo calcula el SERVIDOR con las tarifas oficiales (antes lo enviaba el navegador
    // y un cliente podía pagar lo que quisiera). El navegador solo envía los parámetros del plan.
    $plan = null;
    // La tarifa de reactivación solo aplica a una empresa que de verdad está bloqueada
    if ($origenPago === 'CUENTA_BLOQUEADA' && isset(($cfg['empresasBloqueadas'] ?? [])[$nitKey])) {
        $montoCop = PRECIO_REACTIVACION_CUENTA_COP;
    } else {
        $plan = calcularPrecioPlan([
            'trabajadores' => $entrada['trabajadores'] ?? 10,
            'claseRiesgo' => $entrada['claseRiesgo'] ?? 1,
            'modalidad' => $modalidad,
            'ciclo' => $ciclo,
            'modulos' => $modulos,
            'sistemasTercerizados' => $entrada['sistemasTercerizados'] ?? ['SST'],
        ]);
        if ($plan['requiereAsesor'] && $plan['modalidad'] === 'SOFTWARE_TERCERIZACION') {
            responderWompi(422, [
                'ok' => false,
                'error' => 'Este plan requiere una cotización personalizada con un asesor HSEQ. Escríbenos a ventas@agaesolutions.com.'
            ]);
        }
        $montoCop = (int) $plan['totalConIva'];
    }
    $montoCop = max(1000, $montoCop);
    $amountInCents = $montoCop * 100;
    $currency = 'COP';

    $sufijo = strtoupper(substr(bin2hex(random_bytes(3)), 0, 6));
    $reference = "AGAE-{$nitKey}-" . date('YmdHis') . "-{$sufijo}";

    // Firma de Integridad oficial de Wompi:
    // SHA256(Referencia + MontoEnCentavos + Moneda + SecretoIntegridad)
    $secretParaFirma = $w['integritySecret'] !== ''
        ? $w['integritySecret']
        : 'agae_demo_integrity_secret_2026';

    $cadenaIntegridad = $reference . (string) $amountInCents . $currency . $secretParaFirma;
    $signature = hash('sha256', $cadenaIntegridad);

    $protocolo = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'https';
    $host = $_SERVER['HTTP_HOST'] ?? 'agaesolutions.com';
    $redirectUrl = "{$protocolo}://{$host}/?vista=app&wompi_ref=" . urlencode($reference);

    $modoEfectivo = ($w['tieneLlavesReales'] && $w['modo'] !== 'SIMULADO') ? $w['modo'] : 'SIMULADO';

    $nuevaTransaccion = [
        'reference' => $reference,
        'nit' => $nitKey,
        'nitOriginal' => $nitRaw,
        'empresa' => $empresa,
        'email' => $email,
        'nombre' => $nombre,
        'telefono' => $telefono,
        'ciudad' => $ciudad,
        'amountCop' => $montoCop,
        'amountInCents' => $amountInCents,
        'currency' => $currency,
        'ciclo' => $ciclo,
        'modalidad' => $modalidad,
        'modulos' => $modulos,
        'planCalculado' => $plan,
        'montoSolicitadoNavegador' => (int) round((float) ($entrada['montoCop'] ?? 0)),
        'origen' => $origenPago,
        'modo' => $modoEfectivo,
        'status' => 'PENDING',
        'signature' => $signature,
        'createdAt' => date('c'),
        'updatedAt' => date('c')
    ];

    if (!is_array($cfg['transaccionesWompi'] ?? null)) {
        $cfg['transaccionesWompi'] = [];
    }
    // Mantener máximo 200 transacciones recientes para no sobrecargar el archivo
    if (count($cfg['transaccionesWompi']) > 200) {
        $cfg['transaccionesWompi'] = array_slice($cfg['transaccionesWompi'], -150, null, true);
    }
    $cfg['transaccionesWompi'][$reference] = $nuevaTransaccion;
    guardarConfigSuperAdminWompi($cfg);

    // Construir URL de Web Checkout oficial de Wompi por si se usa redirección
    $queryWompi = http_build_query([
        'public-key' => $w['publicKey'] ?: 'pub_test_wompi_pendiente_configurar',
        'currency' => $currency,
        'amount-in-cents' => $amountInCents,
        'reference' => $reference,
        'signature:integrity' => $signature,
        'redirect-url' => $redirectUrl,
        'customer-data:email' => $email,
        'customer-data:full-name' => $nombre,
        'customer-data:phone-number' => $telefono,
        'customer-data:legal-id' => $nitKey,
        'customer-data:legal-id-type' => 'NIT'
    ]);
    $webCheckoutUrl = 'https://checkout.wompi.co/p/?' . $queryWompi;

    responderWompi(200, [
        'ok' => true,
        'modo' => $modoEfectivo,
        'tieneLlavesReales' => $w['tieneLlavesReales'],
        'publicKey' => $w['publicKey'],
        'reference' => $reference,
        'amountCop' => $montoCop,
        'amountInCents' => $amountInCents,
        'currency' => $currency,
        'signature' => $signature,
        'redirectUrl' => $redirectUrl,
        'webCheckoutUrl' => $webCheckoutUrl,
        'customerData' => [
            'email' => $email,
            'fullName' => $nombre,
            'phoneNumber' => $telefono,
            'phoneNumberPrefix' => '+57',
            'legalId' => $nitKey,
            'legalIdType' => 'NIT'
        ]
    ]);
}

// ============================================================================
// 3. CONFIRMAR / VERIFICAR TRANSACCIÓN WOMPI Y DESBLOQUEAR / ACTIVAR CUENTA
// ============================================================================
if ($accion === 'confirmar_pago' && $metodo === 'POST') {
    // SEGURIDAD: antes el estado "APPROVED" y el NIT venían del navegador, así que cualquiera podía marcar
    // como pagada (y desbloquear) cualquier empresa. Ahora solo cuenta lo que responde la API de Wompi.
    $entrada = obtenerEntradaJsonWompi();
    $reference = trim((string) ($entrada['reference'] ?? ''));
    $transactionId = trim((string) ($entrada['transactionId'] ?? ''));

    superAdminConfigBloquear(); // leer → modificar → guardar sin choques
    $cfg = leerConfigSuperAdminWompi();
    $w = obtenerConfigWompiActual($cfg);
    if (!is_array($cfg['transaccionesWompi'] ?? null)) {
        $cfg['transaccionesWompi'] = [];
    }
    $txGuardada = $reference !== '' ? ($cfg['transaccionesWompi'][$reference] ?? null) : null;

    // Modo SIMULADO (sin llaves reales): no hay pago real, así que NO se activa ni desbloquea ninguna cuenta.
    if (!$w['tieneLlavesReales'] || $w['modo'] === 'SIMULADO') {
        if (is_array($txGuardada)) {
            $cfg['transaccionesWompi'][$reference] = array_merge($txGuardada, [
                'status' => 'SIMULADO',
                'updatedAt' => date('c')
            ]);
            guardarConfigSuperAdminWompi($cfg);
        }
        responderWompi(200, [
            'ok' => false,
            'simulado' => true,
            'status' => 'SIMULADO',
            'reference' => $reference,
            'transactionId' => $transactionId,
            'cuentaActivadaYAlDia' => false,
            'mensaje' => 'La pasarela Wompi está en modo simulado: no se procesó ningún cobro real ni se modificó el estado de pago de la cuenta.'
        ]);
    }

    $datosApiWompi = consultarTransaccionWompi($w, $transactionId);
    if ($datosApiWompi === null) {
        responderWompi(202, [
            'ok' => false,
            'status' => 'PENDING',
            'reference' => $reference,
            'transactionId' => $transactionId,
            'cuentaActivadaYAlDia' => false,
            'mensaje' => 'No fue posible verificar el pago con Wompi en este momento. Si el cobro fue exitoso, la cuenta se activará automáticamente al recibir la confirmación de Wompi.'
        ]);
    }

    $statusFinal = strtoupper((string) ($datosApiWompi['status'] ?? 'PENDING'));
    $referenciaWompi = (string) ($datosApiWompi['reference'] ?? '');
    $metodoPago = strtoupper((string) ($datosApiWompi['payment_method_type'] ?? 'WOMPI'));
    $montoCop = (int) round(((int) ($datosApiWompi['amount_in_cents'] ?? 0)) / 100);
    $monedaOk = strtoupper((string) ($datosApiWompi['currency'] ?? '')) === 'COP';
    $txGuardada = $cfg['transaccionesWompi'][$referenciaWompi] ?? null;
    $nitKey = nitDeReferenciaWompi($referenciaWompi);

    // La referencia de Wompi debe ser una generada por este servidor y coincidir con la que se confirma
    if ($nitKey === '' || ($reference !== '' && $reference !== $referenciaWompi) || !$monedaOk) {
        responderWompi(400, [
            'ok' => false,
            'status' => 'RECHAZADO',
            'reference' => $reference,
            'transactionId' => $transactionId,
            'cuentaActivadaYAlDia' => false,
            'mensaje' => 'La transacción no corresponde a un pago generado por AGAE Integral 360+.'
        ]);
    }
    // Si el pago es menor al monto con el que se creó la transacción, no se acepta
    if (is_array($txGuardada) && $montoCop < (int) ($txGuardada['amountCop'] ?? 0)) {
        $statusFinal = 'MONTO_INSUFICIENTE';
    }

    $txActualizada = array_merge($txGuardada ?? [], [
        'reference' => $referenciaWompi,
        'transactionId' => (string) ($datosApiWompi['id'] ?? $transactionId),
        'nit' => $nitKey,
        'amountCop' => $montoCop,
        'paymentMethod' => $metodoPago,
        'status' => $statusFinal,
        'verificadoConWompi' => true,
        'updatedAt' => date('c')
    ]);
    $cfg['transaccionesWompi'][$referenciaWompi] = $txActualizada;

    if ($statusFinal === 'APPROVED') {
        activarCuentaPorPagoExitoso($nitKey, $cfg, $txActualizada);
    }

    guardarConfigSuperAdminWompi($cfg);

    responderWompi(200, [
        'ok' => ($statusFinal === 'APPROVED'),
        'status' => $statusFinal,
        'reference' => $referenciaWompi,
        'transactionId' => $txActualizada['transactionId'],
        'nitKey' => $nitKey,
        'paymentMethod' => $metodoPago,
        'amountCop' => $montoCop,
        'cuentaActivadaYAlDia' => ($statusFinal === 'APPROVED'),
        'mensaje' => $statusFinal === 'APPROVED'
            ? 'Pago aprobado exitosamente a través de Wompi. La suscripción de la empresa ha quedado AL DÍA y activa.'
            : "El estado de la transacción en Wompi es: {$statusFinal}."
    ]);
}

// ============================================================================
// 4. WEBHOOK OFICIAL DE EVENTOS DE WOMPI (transaction.updated)
// ============================================================================
if ($accion === 'webhook' && $metodo === 'POST') {
    $evento = obtenerEntradaJsonWompi();
    superAdminConfigBloquear(); // leer → modificar → guardar sin choques
    $cfg = leerConfigSuperAdminWompi();
    $w = obtenerConfigWompiActual($cfg);

    $txData = $evento['data']['transaction'] ?? null;
    if (!is_array($txData)) {
        responderWompi(400, ['ok' => false, 'error' => 'Payload de evento Wompi inválido.']);
    }

    // SEGURIDAD: la firma del evento es OBLIGATORIA. Antes, si faltaba la firma o no había eventsSecret,
    // se aceptaba cualquier evento falso "APPROVED" y se activaba/desbloqueaba la cuenta.
    if ($w['eventsSecret'] === '' || !isset($evento['signature']['properties'], $evento['signature']['checksum'])) {
        responderWompi(401, ['ok' => false, 'error' => 'Evento Webhook sin firma o sin secreto de eventos configurado.']);
    }
    {
        $propiedades = (array) $evento['signature']['properties'];
        $concatenado = '';
        foreach ($propiedades as $prop) {
            // Ejemplo de propiedad: "transaction.id", "transaction.status", "transaction.amount_in_cents"
            $partesProp = explode('.', (string) $prop);
            $valor = $evento['data'] ?? [];
            foreach ($partesProp as $p) {
                $valor = is_array($valor) ? ($valor[$p] ?? '') : '';
            }
            $concatenado .= (string) $valor;
        }
        $timestamp = (string) ($evento['timestamp'] ?? '');
        $concatenado .= $timestamp . $w['eventsSecret'];
        $checksumCalculado = hash('sha256', $concatenado);
        $checksumRecibido = strtolower((string) $evento['signature']['checksum']);

        if (!hash_equals(strtolower($checksumCalculado), $checksumRecibido)) {
            responderWompi(401, ['ok' => false, 'error' => 'Firma de evento Webhook Wompi no válida.']);
        }
    }

    $reference = trim((string) ($txData['reference'] ?? ''));
    $status = strtoupper(trim((string) ($txData['status'] ?? 'PENDING')));
    $transactionId = trim((string) ($txData['id'] ?? ''));
    $metodoPago = strtoupper(trim((string) ($txData['payment_method_type'] ?? 'WOMPI')));
    $amountInCents = (int) ($txData['amount_in_cents'] ?? 0);
    $amountCop = (int) round($amountInCents / 100);

    if (!is_array($cfg['transaccionesWompi'] ?? null)) {
        $cfg['transaccionesWompi'] = [];
    }

    $txGuardada = $cfg['transaccionesWompi'][$reference] ?? [];
    $nitKey = nitDeReferenciaWompi($reference);
    if (strtoupper((string) ($txData['currency'] ?? 'COP')) !== 'COP'
        || (!empty($txGuardada['amountCop']) && $amountCop < (int) $txGuardada['amountCop'])) {
        $status = 'MONTO_INSUFICIENTE';
    }

    $txActualizada = array_merge($txGuardada, [
        'reference' => $reference,
        'transactionId' => $transactionId,
        'nit' => $nitKey,
        'amountCop' => $amountCop,
        'amountInCents' => $amountInCents,
        'paymentMethod' => $metodoPago,
        'status' => $status,
        'webhookReceivedAt' => date('c'),
        'updatedAt' => date('c')
    ]);

    if ($reference !== '') {
        $cfg['transaccionesWompi'][$reference] = $txActualizada;
    }

    if ($status === 'APPROVED' && $nitKey !== '') {
        activarCuentaPorPagoExitoso($nitKey, $cfg, $txActualizada);
    }

    guardarConfigSuperAdminWompi($cfg);

    responderWompi(200, [
        'ok' => true,
        'reference' => $reference,
        'status' => $status,
        'nitKey' => $nitKey
    ]);
}

// ============================================================================
// 5. ENDPOINTS ADMINISTRATIVOS (SUPER-ADMIN): CONFIGURAR LLAVES E HISTORIAL
// ============================================================================
if (!verificarTokenAdminWompi()) {
    responderWompi(401, [
        'ok' => false,
        'error' => 'Sesión de Super-Administrador requerida para configurar las llaves de Wompi.'
    ]);
}

if ($accion === 'obtener_config_admin') {
    $cfg = leerConfigSuperAdminWompi();
    $w = obtenerConfigWompiActual($cfg);
    $transacciones = is_array($cfg['transaccionesWompi'] ?? null)
        ? array_reverse(array_values($cfg['transaccionesWompi']))
        : [];

    $protocolo = 'https';
    $host = $_SERVER['HTTP_HOST'] ?? 'agaesolutions.com';
    $webhookUrl = "{$protocolo}://{$host}/api/wompi.php?accion=webhook";

    responderWompi(200, [
        'ok' => true,
        'wompiConfig' => $w,
        'webhookUrl' => $webhookUrl,
        'transacciones' => array_slice($transacciones, 0, 100)
    ]);
}

if ($accion === 'guardar_config_admin' && $metodo === 'POST') {
    $entrada = obtenerEntradaJsonWompi();
    superAdminConfigBloquear(); // leer → modificar → guardar sin choques
    $cfg = leerConfigSuperAdminWompi();
    $actual = obtenerConfigWompiActual($cfg);

    $modo = strtoupper(trim((string) ($entrada['modo'] ?? $actual['modo'])));
    if (!in_array($modo, ['SIMULADO', 'SANDBOX', 'PRODUCCION'], true)) {
        $modo = 'SIMULADO';
    }

    $publicKey = trim((string) ($entrada['publicKey'] ?? $actual['publicKey']));
    $privateKey = trim((string) ($entrada['privateKey'] ?? $actual['privateKey']));
    $integritySecret = trim((string) ($entrada['integritySecret'] ?? $actual['integritySecret']));
    $eventsSecret = trim((string) ($entrada['eventsSecret'] ?? $actual['eventsSecret']));
    $comercioNombre = trim((string) ($entrada['comercioNombre'] ?? $actual['comercioNombre'])) ?: 'AGAE SOLUTIONS S.A.S.';
    $activo = isset($entrada['activo']) ? (bool) $entrada['activo'] : true;

    // Auto-detectar modo si el usuario pega una llave pub_prod_ o pub_test_
    if ($modo === 'SIMULADO' && $publicKey !== '' && $integritySecret !== '') {
        if (str_starts_with($publicKey, 'pub_prod_')) {
            $modo = 'PRODUCCION';
        } elseif (str_starts_with($publicKey, 'pub_test_')) {
            $modo = 'SANDBOX';
        }
    }

    $cfg['wompiConfig'] = [
        'activo' => $activo,
        'modo' => $modo,
        'comercioNombre' => $comercioNombre,
        'publicKey' => $publicKey,
        'privateKey' => $privateKey,
        'integritySecret' => $integritySecret,
        'eventsSecret' => $eventsSecret,
        'actualizado' => date('c')
    ];

    guardarConfigSuperAdminWompi($cfg);

    responderWompi(200, [
        'ok' => true,
        'wompiConfig' => obtenerConfigWompiActual($cfg),
        'mensaje' => 'Configuración de la pasarela Wompi guardada exitosamente en el servidor.'
    ]);
}

responderWompi(400, ['ok' => false, 'error' => 'Acción de pasarela Wompi no reconocida.']);


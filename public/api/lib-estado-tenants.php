<?php
/**
 * AGAE SOLUTIONS — Almacenamiento compartido del estado por empresa (tenant).
 * Lo usan `estado-empresa.php` (clientes) y `admin-master.php` (Super-Admin), para que ambos lean y
 * escriban EXACTAMENTE igual.
 *
 * - Fuente de verdad: `tenants/tenant_{id}.php`, escrito de forma ATÓMICA (temporal + rename)
 *   y, en las operaciones leer-fusionar-escribir, dentro de un BLOQUEO EXCLUSIVO por empresa (`flock`).
 * - Copia opcional en MySQL / MariaDB si existe `config-db.php`.
 * - Respaldos rotativos en `tenants/respaldos/` (máx. 1 cada 15 min, últimos 10 por empresa).
 * - Al leer se usa la versión MÁS RECIENTE entre archivo, MySQL y la base SQLite antigua de /tmp
 *   (esta última solo se lee/borra; ya no se escribe desde el 02/12/2026).
 *
 * Por qué ya no se escribe en SQLite: vivía en /tmp (se borra y puede ser distinta por proceso en hosting
 * compartido) y, si su escritura fallaba ("database is locked"), la lectura devolvía una versión vieja
 * aunque el archivo sí se hubiera guardado. SQLite tampoco es seguro sobre discos NFS.
 */
declare(strict_types=1);

// Este archivo solo se incluye; nunca se ejecuta directamente desde el navegador.
// Quien lo incluye debe definir AGAE_TENANT_LIB antes del require (mismo patrón que config-ia.php).
if (!defined('AGAE_TENANT_LIB')) {
    http_response_code(404);
    exit;
}

const TENANT_CABECERA_PROTEGIDA = "<?php http_response_code(404); exit; ?>\n";
const TENANT_RESPALDOS_MAXIMOS = 10;
const TENANT_RESPALDO_INTERVALO_SEG = 900; // 15 minutos
const TENANT_BLOQUEO_ESPERA_MAX_SEG = 20;

function dirTenants(): string
{
    $dir = __DIR__ . '/tenants';
    if (!is_dir($dir)) {
        @mkdir($dir, 0755, true);
    }
    if (!is_file($dir . '/.htaccess')) {
        @file_put_contents($dir . '/.htaccess', "Deny from all\n");
    }
    return $dir;
}

function rutaArchivoTenant(string $tenantId): string
{
    return dirTenants() . '/tenant_' . $tenantId . '.php';
}

/** Convierte una fecha a timestamp para comparar versiones (0 si no se puede). */
function marcaTiempo($valor): int
{
    if (!is_string($valor) || $valor === '') return 0;
    $t = strtotime($valor);
    return $t === false ? 0 : $t;
}

/** Conector MySQL opcional (solo si existe `config-db.php`). */
function obtenerConexionMysql(): ?PDO
{
    static $intentado = false;
    static $pdo = null;
    if ($intentado) return $pdo;
    $intentado = true;

    $archivoConfig = __DIR__ . '/config-db.php';
    if (!is_file($archivoConfig)) return null;
    try {
        $cfg = require $archivoConfig;
        if (is_array($cfg) && !empty($cfg['host']) && !empty($cfg['dbname']) && !empty($cfg['user'])) {
            $dsn = sprintf(
                'mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
                $cfg['host'],
                (int) ($cfg['port'] ?? 3306),
                $cfg['dbname']
            );
            $pdo = new PDO($dsn, (string) $cfg['user'], (string) ($cfg['pass'] ?? ''), [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
            ]);
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS agae_tenant_states (
                    tenant_id VARCHAR(64) NOT NULL PRIMARY KEY,
                    state_json LONGTEXT NOT NULL,
                    updated_at DATETIME NOT NULL
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            ");
        }
    } catch (Throwable $e) {
        error_log('lib-estado-tenants MySQL no disponible: ' . $e->getMessage());
        $pdo = null;
    }
    return $pdo;
}

/** Base SQLite antigua en /tmp (solo lectura y borrado; no se crea si no existe). */
function obtenerSqliteAntigua(): ?PDO
{
    static $intentado = false;
    static $pdo = null;
    if ($intentado) return $pdo;
    $intentado = true;

    $sqlitePath = sys_get_temp_dir() . '/agae_cloud_tenants.sqlite';
    if (!is_file($sqlitePath) || !class_exists('PDO') || !in_array('sqlite', PDO::getAvailableDrivers(), true)) {
        return null;
    }
    try {
        $pdo = new PDO('sqlite:' . $sqlitePath, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_TIMEOUT => 2
        ]);
    } catch (Throwable $e) {
        $pdo = null;
    }
    return $pdo;
}

/** Decodifica una fila SQL a [estado, timestamp] o null. */
function decodificarFilaTenant(array $row, string $motor): ?array
{
    if (empty($row['state_json'])) return null;
    $decoded = json_decode((string) $row['state_json'], true);
    if (!is_array($decoded)) return null;
    $ts = max(marcaTiempo($decoded['updatedAtServer'] ?? ''), marcaTiempo((string) ($row['updated_at'] ?? '')));
    $decoded['dbEngine'] = $motor;
    return [$decoded, $ts];
}

function leerFilaSql(?PDO $pdo, string $tenantId, string $motor): ?array
{
    if ($pdo === null) return null;
    try {
        $stmt = $pdo->prepare('SELECT state_json, updated_at FROM agae_tenant_states WHERE tenant_id = :tid LIMIT 1');
        $stmt->execute([':tid' => $tenantId]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $row ? decodificarFilaTenant($row, $motor) : null;
    } catch (Throwable $e) {
        error_log("Error leyendo tenant en $motor: " . $e->getMessage());
        return null;
    }
}

function leerArchivoTenantRuta(string $ruta): ?array
{
    if (!is_file($ruta)) return null;
    $contenido = (string) @file_get_contents($ruta);
    if ($contenido === '') return null;
    $pos = strpos($contenido, '{');
    if ($pos === false) return null;
    $datos = json_decode(substr($contenido, $pos), true);
    if (!is_array($datos)) {
        error_log("lib-estado-tenants: JSON corrupto en $ruta");
        return null;
    }
    $ts = max(marcaTiempo($datos['updatedAtServer'] ?? ''), (int) @filemtime($ruta));
    $datos['dbEngine'] = 'archivo';
    return [$datos, $ts];
}

/** Elige la versión con mayor timestamp; en empate gana la primera (archivo). */
function elegirVersionMasReciente(array $candidatos): ?array
{
    $candidatos = array_values(array_filter($candidatos));
    if (count($candidatos) === 0) return null;
    $mejor = $candidatos[0];
    foreach ($candidatos as $c) {
        if ($c[1] > $mejor[1]) $mejor = $c;
    }
    return $mejor[0];
}

/** Estado más reciente de una empresa (o null si no existe). */
function leerEstadoTenant(string $tenantId): ?array
{
    return elegirVersionMasReciente([
        leerArchivoTenantRuta(rutaArchivoTenant($tenantId)),
        leerFilaSql(obtenerConexionMysql(), $tenantId, 'mysql'),
        leerFilaSql(obtenerSqliteAntigua(), $tenantId, 'sqlite-legado'),
    ]);
}

/** Mapa [tenantId => estado más reciente] de todas las empresas (para el Super-Admin). */
function listarEstadosTenants(): array
{
    $porTenant = [];

    foreach ([[obtenerConexionMysql(), 'mysql'], [obtenerSqliteAntigua(), 'sqlite-legado']] as [$pdo, $motor]) {
        if ($pdo === null) continue;
        try {
            $stmt = $pdo->query('SELECT tenant_id, state_json, updated_at FROM agae_tenant_states');
            while ($stmt && ($row = $stmt->fetch(PDO::FETCH_ASSOC))) {
                $tid = (string) ($row['tenant_id'] ?? '');
                if ($tid === '') continue;
                $v = decodificarFilaTenant($row, $motor);
                if ($v !== null) $porTenant[$tid][] = $v;
            }
        } catch (Throwable $e) {
            error_log("Error listando tenants en $motor: " . $e->getMessage());
        }
    }

    foreach (glob(dirTenants() . '/tenant_*.php') ?: [] as $archivo) {
        $tid = preg_replace('/^tenant_/', '', basename($archivo, '.php')) ?? '';
        if ($tid === '') continue;
        $v = leerArchivoTenantRuta($archivo);
        if ($v !== null) {
            // El archivo va primero para que gane en caso de empate
            $versiones = $porTenant[$tid] ?? [];
            array_unshift($versiones, $v);
            $porTenant[$tid] = $versiones;
        }
    }

    $mapa = [];
    foreach ($porTenant as $tid => $versiones) {
        $estado = elegirVersionMasReciente($versiones);
        if ($estado !== null) $mapa[(string) $tid] = $estado;
    }
    return $mapa;
}

function respaldarArchivoTenant(string $tenantId, string $ruta): void
{
    if (!is_file($ruta)) return;
    $dirRespaldos = dirTenants() . '/respaldos';
    if (!is_dir($dirRespaldos)) {
        @mkdir($dirRespaldos, 0755, true);
    }
    $patron = $dirRespaldos . '/tenant_' . $tenantId . '_*.php';
    $existentes = glob($patron) ?: [];
    sort($existentes);
    $ultimo = end($existentes);
    if ($ultimo !== false && (time() - (int) @filemtime($ultimo)) < TENANT_RESPALDO_INTERVALO_SEG) {
        return;
    }
    @copy($ruta, $dirRespaldos . '/tenant_' . $tenantId . '_' . date('Ymd_His') . '.php');
    $existentes = glob($patron) ?: [];
    sort($existentes);
    while (count($existentes) > TENANT_RESPALDOS_MAXIMOS) {
        @unlink(array_shift($existentes));
    }
}

/** Guarda el estado COMPLETO de una empresa (escritura atómica). */
function guardarEstadoTenant(string $tenantId, array $estado): bool
{
    unset($estado['dbEngine']);
    $estado['updatedAtServer'] = date('c');
    $json = json_encode($estado, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($json === false) {
        error_log('lib-estado-tenants: json_encode falló para ' . $tenantId . ': ' . json_last_error_msg());
        return false;
    }

    $ruta = rutaArchivoTenant($tenantId);
    respaldarArchivoTenant($tenantId, $ruta);

    $tmp = $ruta . '.tmp-' . bin2hex(random_bytes(4));
    if (@file_put_contents($tmp, TENANT_CABECERA_PROTEGIDA . $json, LOCK_EX) === false) {
        @unlink($tmp);
        error_log('lib-estado-tenants: no se pudo escribir el temporal de ' . $tenantId);
        return false;
    }
    if (!@rename($tmp, $ruta)) {
        @unlink($tmp);
        error_log('lib-estado-tenants: no se pudo reemplazar el archivo de ' . $tenantId);
        return false;
    }

    // Copia en MySQL (opcional). Si falla, el archivo ya quedó guardado y es la versión más reciente.
    $mysql = obtenerConexionMysql();
    if ($mysql !== null) {
        try {
            $stmt = $mysql->prepare("
                INSERT INTO agae_tenant_states (tenant_id, state_json, updated_at)
                VALUES (:tid, :json, :now)
                ON DUPLICATE KEY UPDATE state_json = VALUES(state_json), updated_at = VALUES(updated_at)
            ");
            $stmt->execute([':tid' => $tenantId, ':json' => $json, ':now' => date('Y-m-d H:i:s')]);
        } catch (Throwable $e) {
            error_log('Error guardando tenant en MySQL: ' . $e->getMessage());
        }
    }
    return true;
}

/**
 * Elimina una empresa de TODOS los almacenes (archivo, MySQL y SQLite antigua) para que no "reviva".
 * Los respaldos se conservan.
 */
function eliminarEstadoTenant(string $tenantId): void
{
    foreach ([obtenerConexionMysql(), obtenerSqliteAntigua()] as $pdo) {
        if ($pdo === null) continue;
        try {
            $stmt = $pdo->prepare('DELETE FROM agae_tenant_states WHERE tenant_id = :tid');
            $stmt->execute([':tid' => $tenantId]);
        } catch (Throwable $e) {
            error_log('Error borrando tenant en SQL: ' . $e->getMessage());
        }
    }
    $ruta = rutaArchivoTenant($tenantId);
    if (is_file($ruta)) {
        @unlink($ruta);
    }
}

/**
 * Adquiere el BLOQUEO EXCLUSIVO de una empresa (espera hasta TENANT_BLOQUEO_ESPERA_MAX_SEG).
 * Devuelve el manejador, o null si no se pudo. Si el script termina (exit/responder) el sistema
 * operativo libera el bloqueo automáticamente.
 * @return resource|null
 */
function adquirirBloqueoTenant(string $tenantId)
{
    $rutaLock = dirTenants() . '/tenant_' . $tenantId . '.lock';
    $h = @fopen($rutaLock, 'c');
    if ($h === false) {
        error_log('lib-estado-tenants: no se pudo abrir el bloqueo de ' . $tenantId);
        return null;
    }
    $limite = microtime(true) + TENANT_BLOQUEO_ESPERA_MAX_SEG;
    while (!flock($h, LOCK_EX | LOCK_NB)) {
        if (microtime(true) > $limite) {
            fclose($h);
            return null;
        }
        usleep(50000);
    }
    return $h;
}

/** @param resource|null $h */
function liberarBloqueoTenant($h): void
{
    if (is_resource($h)) {
        flock($h, LOCK_UN);
        fclose($h);
    }
}

/**
 * Ejecuta $fn con BLOQUEO EXCLUSIVO por empresa. Devuelve null si no se obtuvo el bloqueo a tiempo.
 * No llamar responder()/exit dentro de $fn.
 */
function conBloqueoTenant(string $tenantId, callable $fn)
{
    $h = adquirirBloqueoTenant($tenantId);
    if ($h === null) return null;
    try {
        return $fn();
    } finally {
        liberarBloqueoTenant($h);
    }
}

/**
 * Fusiona la lista de trabajadores POR TRABAJADOR (por `id`) en lugar de reemplazar la lista completa.
 *
 * Antes, cada guardado reemplazaba `workers` entero: si un navegador enviaba una lista vieja o incompleta
 * (p. ej. agregó un trabajador antes de terminar de cargar los datos de la nube), se borraban los demás.
 * Ahora:
 *  - Un trabajador que llega se inserta o actualiza; si el guardado tiene un `updatedAt` MÁS RECIENTE,
 *    se conserva el guardado (otro dispositivo lo modificó después).
 *  - Un trabajador que no llega NO se borra (los retiros son lógicos: cambian el estado del trabajador).
 *  - Vaciar la base de trabajadores solo ocurre con `allowEmptyWorkers` (acción explícita "purgar").
 */
function fusionarTrabajadores(array $actuales, array $entrantes): array
{
    $resultado = [];
    $indice = [];
    foreach ($actuales as $w) {
        if (!is_array($w) || empty($w['id'])) continue;
        $id = (string) $w['id'];
        $indice[$id] = count($resultado);
        $resultado[] = $w;
    }
    $nuevos = [];
    foreach ($entrantes as $w) {
        if (!is_array($w) || empty($w['id'])) continue;
        $id = (string) $w['id'];
        if (isset($indice[$id])) {
            $guardado = $resultado[$indice[$id]];
            if (trabajadorGuardadoEsMasReciente((string) ($guardado['updatedAt'] ?? ''), (string) ($w['updatedAt'] ?? ''))) {
                continue;
            }
            $resultado[$indice[$id]] = $w;
        } else {
            $indice[$id] = -1;
            $nuevos[] = $w;
        }
    }
    // Los nuevos van primero (mismo orden que usa la plataforma: el más reciente arriba)
    return deduplicarTrabajadoresPorDocumento(array_merge($nuevos, $resultado));
}

/**
 * Un trabajador = una cédula: si hay varias copias con la misma cédula (p. ej. el mismo Excel importado
 * varias veces), se conserva solo la preferida. Misma regla que `deduplicateWorkers()` del cliente
 * (src/lib/store-utils/workers.ts): `updatedAt` más reciente y, en empate, el `id` menor.
 */
function deduplicarTrabajadoresPorDocumento(array $trabajadores): array
{
    $mejor = [];
    foreach ($trabajadores as $i => $w) {
        $doc = preg_replace('/\D/', '', (string) ($w['docNumber'] ?? ''));
        if (strlen($doc) < 6) continue;
        if (!isset($mejor[$doc]) || trabajadorPreferido($w, $trabajadores[$mejor[$doc]])) {
            $mejor[$doc] = $i;
        }
    }
    $resultado = [];
    foreach ($trabajadores as $i => $w) {
        $doc = preg_replace('/\D/', '', (string) ($w['docNumber'] ?? ''));
        if (strlen($doc) >= 6 && $mejor[$doc] !== $i) continue;
        $resultado[] = $w;
    }
    return $resultado;
}

function trabajadorPreferido(array $a, array $b): bool
{
    $fa = (string) ($a['updatedAt'] ?? '');
    $fb = (string) ($b['updatedAt'] ?? '');
    if (trabajadorGuardadoEsMasReciente($fa, $fb)) return true;
    if (trabajadorGuardadoEsMasReciente($fb, $fa)) return false;
    $na = substr(str_replace('T', ' ', trim($fa)), 0, 19);
    $nb = substr(str_replace('T', ' ', trim($fb)), 0, 19);
    if (($na === '') !== ($nb === '')) return $na !== '';
    return strcmp((string) ($a['id'] ?? ''), (string) ($b['id'] ?? '')) < 0;
}

/**
 * true si la fecha guardada es ESTRICTAMENTE más reciente que la entrante.
 * Acepta "2026-12-02", "2026-12-02 10:00:00" y "2026-12-02T10:00:00.000Z": compara con la precisión
 * que tengan ambas (si una es solo fecha, se compara por día). En empate gana el entrante.
 */
function trabajadorGuardadoEsMasReciente(string $guardado, string $entrante): bool
{
    $normalizar = static fn(string $f): string => substr(str_replace('T', ' ', trim($f)), 0, 19);
    $g = $normalizar($guardado);
    $e = $normalizar($entrante);
    if ($g === '' || $e === '') return false;
    $n = min(strlen($g), strlen($e));
    return strcmp(substr($g, 0, $n), substr($e, 0, $n)) > 0;
}

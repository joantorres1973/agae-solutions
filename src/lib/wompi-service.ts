/**
 * AGAE SOLUTIONS — Cliente de Pasarela de Pagos en Línea con Wompi (Bancolombia)
 *
 * Conecta con:
 *   - Backend `/api/wompi.php` (generación de firma SHA-256 de integridad, validación y desbloqueo automático)
 *   - Widget Oficial de Wompi (`https://checkout.wompi.co/widget.js`)
 *   - Web Checkout de Wompi (`https://checkout.wompi.co/p/`)
 */

export type WompiMode = 'SIMULADO' | 'SANDBOX' | 'PRODUCCION';

export interface WompiPublicConfig {
  ok: boolean;
  activo: boolean;
  modo: WompiMode;
  modoConfigurado?: WompiMode;
  tieneLlavesReales: boolean;
  publicKey: string;
  comercioNombre: string;
  moneda: 'COP';
  metodosHabilitados: string[];
}

export interface WompiAdminConfig {
  activo: boolean;
  modo: WompiMode;
  comercioNombre: string;
  publicKey: string;
  privateKey: string;
  integritySecret: string;
  eventsSecret: string;
  tieneLlavesReales?: boolean;
  actualizado?: string;
}

export interface WompiTransactionRecord {
  reference: string;
  transactionId?: string;
  nit: string;
  empresa: string;
  email: string;
  nombre?: string;
  telefono?: string;
  amountCop: number;
  amountInCents: number;
  currency: string;
  ciclo?: string;
  modalidad?: string;
  modulos?: string[];
  paymentMethod?: string;
  modo?: WompiMode;
  status: 'APPROVED' | 'DECLINED' | 'VOIDED' | 'ERROR' | 'PENDING' | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateWompiSessionInput {
  nit: string;
  empresa: string;
  email: string;
  nombre: string;
  telefono: string;
  ciudad?: string;
  /** Solo referencia/visualización: el monto real lo calcula el servidor con los parámetros del plan. */
  montoCop: number;
  ciclo?: string;
  modalidad?: string;
  modulos?: string[];
  trabajadores?: number;
  claseRiesgo?: number;
  sistemasTercerizados?: string[];
  origen?: 'CHECKOUT' | 'CUENTA_BLOQUEADA' | 'RENOVACION';
}

export interface WompiSignedSession {
  ok: boolean;
  modo: WompiMode;
  tieneLlavesReales: boolean;
  publicKey: string;
  reference: string;
  amountCop: number;
  amountInCents: number;
  currency: 'COP';
  signature: string;
  redirectUrl: string;
  webCheckoutUrl: string;
  customerData: {
    email: string;
    fullName: string;
    phoneNumber: string;
    phoneNumberPrefix: string;
    legalId: string;
    legalIdType: string;
  };
}

const LOCAL_WOMPI_CONFIG_KEY = 'agae_wompi_admin_config_v1';
const LOCAL_WOMPI_TX_KEY = 'agae_wompi_transactions_v1';

declare global {
  interface Window {
    WidgetCheckout?: new (config: Record<string, unknown>) => {
      open: (callback: (result: { transaction?: Record<string, unknown> }) => void) => void;
    };
  }
}

async function sha256HexBrowser(message: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return 'sim_sig_' + Math.random().toString(36).slice(2);
}

function getLocalWompiConfig(): WompiAdminConfig {
  if (typeof window === 'undefined') {
    return {
      activo: true,
      modo: 'SIMULADO',
      comercioNombre: 'AGAE SOLUTIONS S.A.S.',
      publicKey: '',
      privateKey: '',
      integritySecret: '',
      eventsSecret: ''
    };
  }
  try {
    const raw = localStorage.getItem(LOCAL_WOMPI_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        activo: parsed.activo !== false,
        modo: parsed.modo || 'SIMULADO',
        comercioNombre: parsed.comercioNombre || 'AGAE SOLUTIONS S.A.S.',
        publicKey: parsed.publicKey || '',
        privateKey: parsed.privateKey || '',
        integritySecret: parsed.integritySecret || '',
        eventsSecret: parsed.eventsSecret || '',
        tieneLlavesReales: Boolean(parsed.publicKey && parsed.integritySecret),
        actualizado: parsed.actualizado || ''
      };
    }
  } catch {}
  return {
    activo: true,
    modo: 'SIMULADO',
    comercioNombre: 'AGAE SOLUTIONS S.A.S.',
    publicKey: '',
    privateKey: '',
    integritySecret: '',
    eventsSecret: '',
    tieneLlavesReales: false
  };
}

export async function fetchWompiPublicConfig(): Promise<WompiPublicConfig> {
  try {
    const res = await fetch('/api/wompi.php?accion=config_publica', {
      method: 'GET',
      cache: 'no-store'
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.ok) {
        return data as WompiPublicConfig;
      }
    }
  } catch {}

  const local = getLocalWompiConfig();
  const tieneLlaves = Boolean(local.publicKey && local.integritySecret);
  return {
    ok: true,
    activo: local.activo,
    modo: tieneLlaves ? local.modo : 'SIMULADO',
    modoConfigurado: local.modo,
    tieneLlavesReales: tieneLlaves,
    publicKey: local.publicKey,
    comercioNombre: local.comercioNombre,
    moneda: 'COP',
    metodosHabilitados: ['CARD', 'PSE', 'NEQUI', 'BANCOLOMBIA_TRANSFER', 'DAVIPLATA']
  };
}

export async function createWompiPaymentSession(
  input: CreateWompiSessionInput
): Promise<WompiSignedSession> {
  try {
    const res = await fetch('/api/wompi.php?accion=crear_transaccion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.ok) {
        return data as WompiSignedSession;
      }
    }
  } catch {}

  // Fallback en navegador (desarrollo local)
  const localCfg = getLocalWompiConfig();
  const nitClean = (input.nit || '').replace(/[^0-9a-zA-Z]/g, '').slice(0, 9) || 'SINNIT';
  const amountCop = Math.max(1000, Math.round(input.montoCop || 0));
  const amountInCents = amountCop * 100;
  const reference = `AGAE-${nitClean}-${Date.now()}`;
  const secret = localCfg.integritySecret || 'agae_demo_integrity_secret_2026';
  const signature = await sha256HexBrowser(`${reference}${amountInCents}COP${secret}`);
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://agaesolutions.com';
  const redirectUrl = `${origin}/?vista=app&wompi_ref=${encodeURIComponent(reference)}`;
  const tieneLlaves = Boolean(localCfg.publicKey && localCfg.integritySecret);

  const params = new URLSearchParams({
    'public-key': localCfg.publicKey || 'pub_test_wompi_pendiente_configurar',
    currency: 'COP',
    'amount-in-cents': String(amountInCents),
    reference,
    'signature:integrity': signature,
    'redirect-url': redirectUrl,
    'customer-data:email': input.email || 'cliente@empresa.com',
    'customer-data:full-name': input.nombre || 'Representante Legal',
    'customer-data:phone-number': (input.telefono || '3000000000').replace(/[^0-9]/g, ''),
    'customer-data:legal-id': nitClean,
    'customer-data:legal-id-type': 'NIT'
  });

  return {
    ok: true,
    modo: tieneLlaves && localCfg.modo !== 'SIMULADO' ? localCfg.modo : 'SIMULADO',
    tieneLlavesReales: tieneLlaves,
    publicKey: localCfg.publicKey,
    reference,
    amountCop,
    amountInCents,
    currency: 'COP',
    signature,
    redirectUrl,
    webCheckoutUrl: `https://checkout.wompi.co/p/?${params.toString()}`,
    customerData: {
      email: input.email || 'cliente@empresa.com',
      fullName: input.nombre || 'Representante Legal',
      phoneNumber: (input.telefono || '3000000000').replace(/[^0-9]/g, '') || '3000000000',
      phoneNumberPrefix: '+57',
      legalId: nitClean,
      legalIdType: 'NIT'
    }
  };
}

/**
 * Carga dinámicamente el script oficial `https://checkout.wompi.co/widget.js`
 */
export function loadWompiWidgetScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (typeof window.WidgetCheckout === 'function') return Promise.resolve(true);

  return new Promise(resolve => {
    const existing = document.querySelector('script[src*="checkout.wompi.co/widget.js"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof window.WidgetCheckout === 'function'));
      existing.addEventListener('error', () => resolve(false));
      setTimeout(() => resolve(typeof window.WidgetCheckout === 'function'), 2000);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.wompi.co/widget.js';
    script.async = true;
    script.onload = () => resolve(typeof window.WidgetCheckout === 'function');
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

/**
 * Abre el Widget oficial de Wompi en la página actual y devuelve la respuesta cuando el usuario finaliza el pago
 */
export async function openOfficialWompiWidget(
  session: WompiSignedSession
): Promise<{
  completed: boolean;
  status: string;
  transactionId: string;
  paymentMethod: string;
  rawTransaction?: Record<string, unknown>;
}> {
  const loaded = await loadWompiWidgetScript();
  if (!loaded || typeof window.WidgetCheckout !== 'function') {
    throw new Error('No fue posible cargar el componente oficial de Wompi (checkout.wompi.co/widget.js).');
  }

  return new Promise(resolve => {
    const checkout = new window.WidgetCheckout!({
      currency: session.currency,
      amountInCents: session.amountInCents,
      reference: session.reference,
      publicKey: session.publicKey,
      signature: {
        integrity: session.signature
      },
      redirectUrl: session.redirectUrl,
      customerData: {
        email: session.customerData.email,
        fullName: session.customerData.fullName,
        phoneNumber: session.customerData.phoneNumber,
        phoneNumberPrefix: session.customerData.phoneNumberPrefix,
        legalId: session.customerData.legalId,
        legalIdType: session.customerData.legalIdType
      }
    });

    checkout.open(result => {
      const tx = result?.transaction;
      if (!tx) {
        resolve({
          completed: false,
          status: 'CANCELLED',
          transactionId: '',
          paymentMethod: 'WOMPI'
        });
        return;
      }

      resolve({
        completed: true,
        status: String(tx.status || 'APPROVED').toUpperCase(),
        transactionId: String(tx.id || `WOMPI-${Date.now()}`),
        paymentMethod: String(tx.paymentMethodType || tx.payment_method_type || 'WOMPI').toUpperCase(),
        rawTransaction: tx
      });
    });
  });
}

/**
 * Confirma el pago en el servidor, marca la empresa AL_DIA y desbloquea automáticamente si tenía bloqueo por mora
 */
export async function confirmWompiPaymentOnServer(params: {
  reference: string;
  transactionId: string;
  nit: string;
  empresa?: string;
  email?: string;
  montoCop: number;
  paymentMethod: string;
  status: string;
}): Promise<{
  ok: boolean;
  status: string;
  reference: string;
  transactionId: string;
  cuentaActivadaYAlDia: boolean;
  mensaje: string;
}> {
  // Copia local del resultado: SOLO se marca AL_DIA si el servidor verificó el pago con Wompi
  const recordLocally = (status: string, verified: boolean) => {
    if (typeof window === 'undefined') return;
    try {
      const nitClean = (params.nit || '').replace(/^admin\./i, '').split('-')[0].replace(/[^0-9]/g, '').slice(0, 9);
      if (verified && nitClean) {
        const payRaw = localStorage.getItem('agae_superadmin_payment_control_v1');
        const payMap = payRaw ? JSON.parse(payRaw) : {};
        const todayStr = new Date().toISOString().slice(0, 10);
        payMap[nitClean] = {
          estadoPago: 'AL_DIA',
          fechaInicioCobro: todayStr,
          actualizado: new Date().toISOString()
        };
        localStorage.setItem('agae_superadmin_payment_control_v1', JSON.stringify(payMap));
      }

      const txRaw = localStorage.getItem(LOCAL_WOMPI_TX_KEY);
      const txList: WompiTransactionRecord[] = txRaw ? JSON.parse(txRaw) : [];
      txList.unshift({
        reference: params.reference,
        transactionId: params.transactionId,
        nit: params.nit,
        empresa: params.empresa || '',
        email: params.email || '',
        amountCop: params.montoCop,
        amountInCents: params.montoCop * 100,
        currency: 'COP',
        paymentMethod: params.paymentMethod,
        status,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      localStorage.setItem(LOCAL_WOMPI_TX_KEY, JSON.stringify(txList.slice(0, 100)));
    } catch {}
  };

  try {
    const res = await fetch('/api/wompi.php?accion=confirmar_pago', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    const data = await res.json().catch(() => null);
    if (data) {
      recordLocally(String(data.status || params.status), Boolean(data.cuentaActivadaYAlDia));
      {
        return {
          ok: Boolean(data.ok),
          status: String(data.status || params.status),
          reference: String(data.reference || params.reference),
          transactionId: String(data.transactionId || params.transactionId),
          cuentaActivadaYAlDia: Boolean(data.cuentaActivadaYAlDia),
          mensaje: String(data.mensaje || 'Pago procesado correctamente.')
        };
      }
    }
  } catch {}

  // Sin respuesta del servidor el pago NO se da por aprobado (se confirmará con el webhook de Wompi)
  recordLocally('PENDING', false);
  return {
    ok: false,
    status: 'PENDING',
    reference: params.reference,
    transactionId: params.transactionId,
    cuentaActivadaYAlDia: false,
    mensaje: 'No fue posible confirmar el pago con el servidor. Si el cobro fue exitoso, la cuenta se activará automáticamente al recibir la confirmación de Wompi.'
  };
}

/**
 * Funciones para el panel Super-Admin (`/?vista=admin`)
 */
export async function fetchWompiAdminConfig(adminToken: string): Promise<{
  wompiConfig: WompiAdminConfig;
  webhookUrl: string;
  transacciones: WompiTransactionRecord[];
}> {
  try {
    const res = await fetch(
      `/api/wompi.php?accion=obtener_config_admin&adminToken=${encodeURIComponent(adminToken)}`,
      {
        method: 'GET',
        headers: {
          'X-Admin-Token': adminToken,
          Authorization: `Bearer ${adminToken}`
        },
        cache: 'no-store'
      }
    );
    if (res.ok) {
      const data = await res.json();
      if (data && data.ok) {
        if (typeof window !== 'undefined' && data.wompiConfig) {
          localStorage.setItem(LOCAL_WOMPI_CONFIG_KEY, JSON.stringify(data.wompiConfig));
        }
        return {
          wompiConfig: data.wompiConfig,
          webhookUrl: data.webhookUrl || 'https://agaesolutions.com/api/wompi.php?accion=webhook',
          transacciones: Array.isArray(data.transacciones) ? data.transacciones : []
        };
      }
    }
  } catch {}

  const localCfg = getLocalWompiConfig();
  let localTx: WompiTransactionRecord[] = [];
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(LOCAL_WOMPI_TX_KEY);
      if (raw) localTx = JSON.parse(raw);
    } catch {}
  }

  return {
    wompiConfig: localCfg,
    webhookUrl: 'https://agaesolutions.com/api/wompi.php?accion=webhook',
    transacciones: localTx
  };
}

export async function saveWompiAdminConfig(
  adminToken: string,
  config: Partial<WompiAdminConfig>
): Promise<{ ok: boolean; wompiConfig: WompiAdminConfig; mensaje: string }> {
  if (typeof window !== 'undefined') {
    const merged = {
      ...getLocalWompiConfig(),
      ...config,
      actualizado: new Date().toISOString()
    };
    localStorage.setItem(LOCAL_WOMPI_CONFIG_KEY, JSON.stringify(merged));
  }

  try {
    const res = await fetch('/api/wompi.php?accion=guardar_config_admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Token': adminToken,
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        ...config,
        adminToken
      })
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.ok) {
      return {
        ok: true,
        wompiConfig: data.wompiConfig,
        mensaje: data.mensaje || 'Llaves de Wompi guardadas exitosamente en el servidor.'
      };
    }
  } catch {}

  const saved = getLocalWompiConfig();
  return {
    ok: true,
    wompiConfig: saved,
    mensaje: 'Configuración de Wompi guardada.'
  };
}


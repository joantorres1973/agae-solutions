/**
 * AGAE SOLUTIONS — Servicio de Almacenamiento y Sincronización en Tiempo Real
 * para Encuestas de Eficacia en SST (Estándar 2.5.1 - Dec. 1072/15 Art. 2.2.4.6.14)
 */

export interface SurveyQuestionItem {
  id: string;
  number: number;
  text: string;
  dimension: string;
}

export interface WorkerSurveyAnswerItem {
  id: string;
  workerDocument: string; // CC
  workerName: string;
  workerSite?: string;
  submittedAt: string;
  answers: Record<string, 'SI' | 'PARCIAL' | 'NO'>;
  comments?: string;
}

export const SURVEY_RESPONSES_STORAGE_KEY = 'agae_sst_comm_survey_responses';
export const SURVEY_QUESTIONS_STORAGE_KEY = 'agae_sst_comm_survey_questions';
export const SURVEYS_API_URL = '/api/encuestas.php';
export const CLOUD_RELAY_SURVEYS_TOPIC = 'https://ntfy.sh/agae_sst_surveys_relay_v2';

export const DEFAULT_SURVEY_QUESTIONS: SurveyQuestionItem[] = [
  {
    id: 'Q1',
    number: 1,
    text: '¿Conoce los canales oficiales para reportar actos, condiciones inseguras, incidentes o emergencias de SST en la empresa (Código QR, carteleras, jefatura)?',
    dimension: 'Canales Oficiales de Reporte y Emergencia'
  },
  {
    id: 'Q2',
    number: 2,
    text: '¿Ha recibido información clara y oportuna sobre los peligros y riesgos a los que está expuesto en su puesto de trabajo y las normas preventivas?',
    dimension: 'Divulgación de Peligros, Riesgos y Controles'
  },
  {
    id: 'Q3',
    number: 3,
    text: '¿Sabe quiénes conforman el COPASST o quién es el Vigía de SST en su sede y cómo comunicarse con ellos en caso de requerirlo?',
    dimension: 'Participación y Consulta (COPASST / Vigía de SST)'
  },
  {
    id: 'Q4',
    number: 4,
    text: '¿Los comunicados, carteleras, charlas de seguridad de 5 minutos y boletines de SST le resultan comprensibles, útiles y fáciles de entender?',
    dimension: 'Claridad y Utilidad de los Mensajes de SST'
  },
  {
    id: 'Q5',
    number: 5,
    text: '¿Cuando usted realiza una consulta, reporte o sugerencia de seguridad, recibe una respuesta o atención adecuada por parte de la empresa?',
    dimension: 'Retroalimentación y Atención Oportuna'
  }
];

export const INITIAL_DEMO_SURVEY_RESPONSES: WorkerSurveyAnswerItem[] = [
  { id: 'R-01', workerDocument: '1020784952', workerName: 'Marcela Rincón Ortiz', submittedAt: '2026-03-15', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
  { id: 'R-02', workerDocument: '71284912', workerName: 'Carlos Mario Mendoza Beltrán', submittedAt: '2026-03-16', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'PARCIAL' } },
  { id: 'R-03', workerDocument: '1018993411', workerName: 'Andrés Felipe Gómez Restrepo', submittedAt: '2026-03-16', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
  { id: 'R-04', workerDocument: '79845120', workerName: 'Fernando Ortiz Salazar', submittedAt: '2026-03-17', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } },
  { id: 'R-05', workerDocument: '1036920145', workerName: 'Mariana Restrepo Morales', submittedAt: '2026-03-18', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'PARCIAL', Q5: 'SI' } },
  { id: 'R-06', workerDocument: '79654321', workerName: 'Carlos Alberto Mendoza Gutiérrez', submittedAt: '2026-03-19', answers: { Q1: 'SI', Q2: 'SI', Q3: 'SI', Q4: 'SI', Q5: 'SI' } }
];

export function getStoredSurveyResponses(): WorkerSurveyAnswerItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SURVEY_RESPONSES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('Error al leer respuestas de encuesta en localStorage:', e);
    return [];
  }
}

export function saveLocalSurveyResponses(responses: WorkerSurveyAnswerItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SURVEY_RESPONSES_STORAGE_KEY, JSON.stringify(responses));
    window.dispatchEvent(new CustomEvent('agae-survey-updated', { detail: responses }));
  } catch (e) {
    console.error('Error al guardar respuestas en localStorage:', e);
  }
}

export function getStoredSurveyQuestions(): SurveyQuestionItem[] {
  if (typeof window === 'undefined') return DEFAULT_SURVEY_QUESTIONS;
  try {
    const raw = localStorage.getItem(SURVEY_QUESTIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_SURVEY_QUESTIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SURVEY_QUESTIONS;
  } catch (e) {
    return DEFAULT_SURVEY_QUESTIONS;
  }
}

export function saveLocalSurveyQuestions(questions: SurveyQuestionItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SURVEY_QUESTIONS_STORAGE_KEY, JSON.stringify(questions));
  } catch (e) {}
}

/**
 * Guarda y transmite una respuesta de encuesta tanto localmente como al servidor central y Cloud Relay
 */
export async function pushSurveyResponseToServer(response: WorkerSurveyAnswerItem): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  // 1. Guardar localmente
  const current = getStoredSurveyResponses();
  const exists = current.some(
    r => r.id === response.id || (r.workerDocument === response.workerDocument && r.submittedAt === response.submittedAt)
  );
  const updated = exists
    ? current.map(r => (r.id === response.id ? response : r))
    : [response, ...current];
  saveLocalSurveyResponses(updated);

  let phpSuccess = false;
  let relaySuccess = false;

  // 2. Canal Primario: Servidor DonWeb PHP
  try {
    const res = await fetch(`${SURVEYS_API_URL}?accion=guardar`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ response })
    });
    if (res.ok) {
      const data = await res.json();
      phpSuccess = !!data.ok;
    }
  } catch (err) {
    console.warn('Servidor PHP no alcanzable directamente (modo offline/local):', err);
  }

  // 3. Canal de Respaldo Universal: Cloud Relay para sincronización móvil cruzada instantánea
  try {
    const relayRes = await fetch(CLOUD_RELAY_SURVEYS_TOPIC, {
      method: 'POST',
      headers: {
        'Title': `Encuesta Eficacia SST: ${response.workerName} (C.C. ${response.workerDocument})`,
        'Priority': 'default',
        'X-Cache': 'yes',
        'Tags': 'clipboard,ballot_box'
      },
      body: JSON.stringify({
        type: 'SURVEY_RESPONSE_SUBMITTED',
        response,
        timestamp: new Date().toISOString()
      })
    });
    relaySuccess = relayRes.ok;
  } catch (err) {
    console.warn('Cloud Relay no respondió:', err);
  }

  // Disparar eventos para actualización en pestañas abiertas
  window.dispatchEvent(new CustomEvent('agae-survey-submitted', { detail: response }));
  window.dispatchEvent(new CustomEvent('agae-survey-updated', { detail: updated }));
  window.dispatchEvent(new Event('storage'));

  return phpSuccess || relaySuccess;
}

/**
 * Consulta el servidor y Cloud Relay para capturar encuestas diligenciadas por trabajadores en otros dispositivos
 */
export async function syncSurveysWithServer(): Promise<{
  updated: boolean;
  responses: WorkerSurveyAnswerItem[];
  total: number;
}> {
  if (typeof window === 'undefined') {
    return { updated: false, responses: [], total: 0 };
  }

  let serverResponses: WorkerSurveyAnswerItem[] = [];

  // 1. Consultar servidor DonWeb PHP
  try {
    const res = await fetch(`${SURVEYS_API_URL}?accion=listar`, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data.ok && Array.isArray(data.responses)) {
        serverResponses = data.responses;
      }
    }
  } catch {
    // PHP no disponible en local
  }

  // 2. Consultar Cloud Relay universal para capturar respuestas de celulares (recupera mensajes de las últimas 24 horas)
  try {
    const relayRes = await fetch(`${CLOUD_RELAY_SURVEYS_TOPIC}/json?poll=1&since=24h`, { cache: 'no-store' });
    if (relayRes.ok) {
      const text = await relayRes.text();
      const lines = text.trim().split('\n');
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.event === 'message' && msg.message) {
            const payload = JSON.parse(msg.message);
            if (payload.type === 'SURVEY_RESPONSE_SUBMITTED' && payload.response) {
              const resp = payload.response as WorkerSurveyAnswerItem;
              if (
                !serverResponses.some(
                  r => r.id === resp.id || (r.workerDocument === resp.workerDocument && r.submittedAt === resp.submittedAt)
                )
              ) {
                serverResponses.push(resp);
              }
            }
          }
        } catch {}
      }
    }
  } catch {
    // Relay no disponible
  }

  const localResponses = getStoredSurveyResponses();
  const localKeys = new Set(localResponses.map(r => `${r.workerDocument}-${r.submittedAt}`));
  const localIds = new Set(localResponses.map(r => r.id));

  const newFromServer = serverResponses.filter(
    r => !localIds.has(r.id) && !localKeys.has(`${r.workerDocument}-${r.submittedAt}`)
  );

  if (newFromServer.length > 0) {
    const merged = [...newFromServer, ...localResponses];
    saveLocalSurveyResponses(merged);
    return { updated: true, responses: merged, total: merged.length };
  }

  return { updated: false, responses: localResponses, total: localResponses.length };
}

/**
 * Limpia las respuestas de prueba para comenzar recolección limpia con trabajadores reales
 */
export async function clearSurveyResponsesOnServer(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  saveLocalSurveyResponses([]);

  try {
    await fetch(`${SURVEYS_API_URL}?accion=limpiar`, { method: 'POST' });
  } catch {}

  window.dispatchEvent(new CustomEvent('agae-survey-updated', { detail: [] }));
  window.dispatchEvent(new Event('storage'));
  return true;
}


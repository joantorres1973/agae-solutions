import { authHeaders } from './auth-token';
// src/lib/gemini-client.ts
export type GeminiSstModule = 'ASSISTANT' | 'IPERV' | 'EPP' | 'ACPM' | 'EMERGENCY';

export type AiProviderId = 'gemini' | 'openai' | 'anthropic';

export interface GeminiStatusResponse {
  ok: boolean;
  configured: boolean;
  provider?: AiProviderId;
  model: string;
  geminiConfigured?: boolean;
  openaiConfigured?: boolean;
  anthropicConfigured?: boolean;
  geminiModel?: string;
  openaiModel?: string;
  anthropicModel?: string;
  maxTokens?: number;
}

export interface MultiProviderAiConfigPayload {
  provider: AiProviderId;
  geminiApiKey?: string;
  geminiModel?: string;
  openaiApiKey?: string;
  openaiModel?: string;
  anthropicApiKey?: string;
  anthropicModel?: string;
  maxTokens?: number;
}

export async function getGeminiStatus(): Promise<GeminiStatusResponse> {
  if (typeof window === 'undefined') {
    return { ok: false, configured: false, provider: 'gemini', model: 'gemini-3.8-flash' };
  }
  try {
    const resp = await fetch('/api/ia-gemini.php?accion=estado', { cache: 'no-store' });
    const data = await resp.json();
    return {
      ok: Boolean(data.ok),
      configured: Boolean(data.configured),
      provider: (data.provider as AiProviderId) || 'gemini',
      model: data.model || 'gemini-3.8-flash',
      geminiConfigured: Boolean(data.geminiConfigured),
      openaiConfigured: Boolean(data.openaiConfigured),
      anthropicConfigured: Boolean(data.anthropicConfigured),
      geminiModel: data.geminiModel || 'gemini-3.8-flash',
      openaiModel: data.openaiModel || 'gpt-4o-mini',
      anthropicModel: data.anthropicModel || 'claude-haiku-4-5-20251001',
      maxTokens: Number(data.maxTokens || 2048)
    };
  } catch {
    return { ok: false, configured: false, provider: 'gemini', model: 'gemini-3.8-flash' };
  }
}

export async function saveMultiProviderAiConfig(
  payload: MultiProviderAiConfigPayload,
  adminToken?: string
): Promise<GeminiStatusResponse & { message?: string; error?: string }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (adminToken) {
      headers['X-Admin-Token'] = adminToken;
    }
    const resp = await fetch('/api/ia-gemini.php?accion=configurar', {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...payload, adminToken })
    });
    return await resp.json();
  } catch {
    return {
      ok: false,
      configured: false,
      model: payload.geminiModel || 'gemini-3.8-flash',
      error: 'Error de red guardando la configuración de IA.'
    };
  }
}

export async function saveGeminiApiKey(
  apiKey: string,
  model = 'gemini-3.8-flash',
  adminToken?: string
): Promise<{ ok: boolean; message?: string; error?: string }> {
  return saveMultiProviderAiConfig(
    { provider: 'gemini', geminiApiKey: apiKey.trim(), geminiModel: model },
    adminToken
  );
}

export async function askGeminiSst<T = unknown>(params: {
  module: GeminiSstModule;
  prompt: string;
  context?: Record<string, unknown>;
  expectJson?: boolean;
}): Promise<{ ok: boolean; text?: string; json?: T | null; fallback?: boolean; model?: string; error?: string }> {
  if (typeof window === 'undefined') {
    return { ok: false, fallback: true };
  }
  try {
    const resp = await fetch('/api/ia-gemini.php?accion=consultar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(params)
    });
    return await resp.json();
  } catch {
    return { ok: false, fallback: true };
  }
}

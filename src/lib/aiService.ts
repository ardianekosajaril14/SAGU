export interface AiStatusResponse {
  available: boolean;
}

export async function checkAiStatus(): Promise<boolean> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return false;
    const data = (await res.json()) as AiStatusResponse;
    return Boolean(data.available);
  } catch {
    return false;
  }
}

export interface AiGenerateRequest {
  taskType: string;
  params?: Record<string, unknown>;
  prompt?: string;
}

export async function requestAiGeneration<T = unknown>(
  payload: AiGenerateRequest,
): Promise<{ ok: true; data: T } | { ok: false; code?: string; error: string }> {
  try {
    const res = await fetch('/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        code: json.code,
        error: json.error || 'Gagal memproses permintaan AI.',
      };
    }
    return { ok: true, data: json.result as T };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Koneksi ke server AI gagal.',
    };
  }
}

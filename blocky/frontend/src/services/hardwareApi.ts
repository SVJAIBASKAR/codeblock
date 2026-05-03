import type { SimulationCommand } from '../simulation/types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type HardwareMode = 'simulation' | 'arduino' | 'esp32';

export type ConnectRequest =
  | { mode: 'simulation' }
  | { mode: 'arduino'; port: string; baud?: number }
  | { mode: 'esp32'; host: string; esp32_port?: number };

export type ConnectResponse = {
  ok: boolean;
  mode: HardwareMode;
  message: string;
};

export type HardwareStatus = {
  mode: HardwareMode;
  connected: boolean;
};

export type HardwareExecuteResponse = {
  ok: boolean;
  output: string;
  commands: SimulationCommand[];
  error?: string;
  mode: HardwareMode;
};

export type PortListResponse = {
  ports: string[];
};

// ---------------------------------------------------------------------------
// REST helpers
// ---------------------------------------------------------------------------

export async function listPorts(): Promise<PortListResponse> {
  return hwRequest('/hardware/ports');
}

export async function connectHardware(payload: ConnectRequest): Promise<ConnectResponse> {
  return hwRequest('/hardware/connect', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function disconnectHardware(): Promise<ConnectResponse> {
  return hwRequest('/hardware/disconnect', { method: 'POST' });
}

export async function getHardwareStatus(): Promise<HardwareStatus> {
  return hwRequest('/hardware/status');
}

export async function executeOnHardware(code: string): Promise<HardwareExecuteResponse> {
  return hwRequest('/hardware/execute', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

// ---------------------------------------------------------------------------
// WebSocket helper — returns a cleanup function
// ---------------------------------------------------------------------------

/**
 * Open the hardware command-stream WebSocket.
 *
 * @param onCommand  Called for every robot command received from the backend.
 * @param onStatus   Called with a human-readable connection status string.
 * @returns          A `close()` function to cleanly disconnect.
 */
export function openHardwareSocket(
  onCommand: (cmd: SimulationCommand) => void,
  onStatus: (msg: string) => void,
): () => void {
  const wsBase = API_BASE_URL.replace(/^http/, 'ws');
  const ws = new WebSocket(`${wsBase}/hardware/ws`);

  ws.onopen = () => onStatus('WebSocket connected');
  ws.onclose = () => onStatus('WebSocket disconnected');
  ws.onerror = () => onStatus('WebSocket error');
  ws.onmessage = (ev) => {
    try {
      const cmd = JSON.parse(ev.data) as SimulationCommand;
      onCommand(cmd);
    } catch {
      // ignore malformed frames
    }
  };

  return () => ws.close();
}

// ---------------------------------------------------------------------------
// Internal fetch wrapper
// ---------------------------------------------------------------------------

async function hwRequest<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const resp = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init.headers },
    ...init,
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => `HTTP ${resp.status}`);
    let msg = text;
    try {
      const json = JSON.parse(text);
      // FastAPI wraps errors as { detail: "..." | [...] }
      if (typeof json?.detail === 'string') msg = json.detail;
      else if (Array.isArray(json?.detail)) msg = json.detail.map((d: { msg?: string }) => d.msg ?? String(d)).join('; ');
    } catch { /* leave as raw text */ }
    throw new Error(msg);
  }

  return resp.json() as Promise<T>;
}

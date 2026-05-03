const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';
const REQUEST_TIMEOUT_MS = 15_000;

type SaveProjectPayload = {
  id: string | null;
  name: string;
  workspace: unknown;
};

export async function executeCode(code: string) {
  return request('/execute', {
    method: 'POST',
    body: JSON.stringify({ code })
  });
}

export async function saveProject(payload: SaveProjectPayload) {
  return request('/project/save', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function loadProject(projectId: string) {
  return request(`/project/load?project_id=${encodeURIComponent(projectId)}`);
}

async function request(path: string, init: RequestInit = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json', ...init.headers },
      signal: controller.signal,
      ...init
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(message || `Request failed: ${response.status}`);
    }

    return response.json();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Request timed out. Is the backend running?');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

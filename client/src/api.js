const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}

export function getModelSummary() {
  return request('/model');
}

export function predictPrice(payload) {
  return request('/predict', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}



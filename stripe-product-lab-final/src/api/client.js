const API_URL = import.meta.env.VITE_API_URL || "";

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }
  return payload;
}

export const api = {
  health: () => request("/api/health"),
  ensureCustomer: (input) =>
    request("/api/customers/ensure", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  selectCustomer: (reference) =>
    request("/api/customers/select", {
      method: "POST",
      body: JSON.stringify({ reference }),
    }),
  runDemo: (endpoint, input) =>
    request(`/api/demos/${endpoint}`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  createPaymentIntent: (input) =>
    request("/api/payments/create-intent", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  getConnectedAccount: (accountId) =>
    request(`/api/demos/connect/accounts/${accountId}`),
};

export function subscribeToEvents(onEvent, onStatus) {
  const source = new EventSource(`${API_URL}/api/console/events`);
  source.onopen = () => onStatus("connected");
  source.onmessage = (message) => onEvent(JSON.parse(message.data));
  source.onerror = () => onStatus("disconnected");
  return () => source.close();
}

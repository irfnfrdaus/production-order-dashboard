export class ApiError extends Error {
  constructor(message, { status = 0, details = [] } = {}) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// Set once at startup. Passing these in keeps this module independent of the stores.
let session = { getToken: () => null, onUnauthorized: () => {} };

export function configureClient(options) {
  session = options;
}

async function request(path, { method = 'GET', body } = {}) {
  const token = session.getToken();
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }

  const payload = await response.json().catch(() => null);
  if (response.ok) return payload;

  // A 401 with a token means the session ended; without one it is a failed login.
  if (response.status === 401 && token) session.onUnauthorized();
  throw new ApiError(payload?.error?.message ?? 'The server is unavailable. Try again shortly.', {
    status: response.status,
    details: payload?.error?.details,
  });
}

export const api = {
  login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),

  listOrders({ status, page, pageSize }) {
    const query = new URLSearchParams({ page, pageSize });
    if (status) query.set('status', status);
    return request(`/orders?${query}`);
  },

  getSummary: () => request('/orders/summary'),

  createOrder: (order) => request('/orders', { method: 'POST', body: order }),

  updateOrderStatus: (id, status) =>
    request(`/orders/${id}`, { method: 'PATCH', body: { status } }),
};

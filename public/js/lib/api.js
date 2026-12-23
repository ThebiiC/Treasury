/** Calls the store's server. Errors carry a message that can be shown as it is. */
async function request(path, options) {
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error('We could not reach the store. Check your connection and try again.');
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(body.message ?? 'Something went wrong. Please try again.'), {
      status: response.status,
      fields: body.fields ?? {},
    });
  }
  return body;
}

const post = (path, body, options) =>
  request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...options });

/** Fitting times as { open, taken }. */
export const fetchSlots = () => request('/api/slots');

export const createBooking = async (details) => (await post('/api/bookings', details)).booking;

export const sendActivity = (event) => post('/api/activity', event, { keepalive: true });

export const fetchOwnerSummary = (password) =>
  request('/api/owner/summary', { headers: { Authorization: `Bearer ${encodeURIComponent(password)}` } });

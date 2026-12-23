const MAX_BODY_BYTES = 10_000;

/** An error that is safe to show to the person who made the request. */
export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

/** Requiring JSON also stops other websites from posting forms to the store. */
export async function readJson(request) {
  if (!request.headers['content-type']?.startsWith('application/json')) throw new HttpError(415, 'Send the request as JSON.');
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'That request is too large.');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'That request could not be read.');
  }
}

/** Returns a function that throws once a caller goes over the limit within the time window. */
export function createLimiter(limit, windowMs, now) {
  const callers = new Map();
  return (caller) => {
    const time = now();
    for (const [key, entry] of callers) if (entry.until <= time) callers.delete(key);
    const entry = callers.get(caller) ?? { count: 0, until: time + windowMs };
    entry.count += 1;
    callers.set(caller, entry);
    if (entry.count > limit) throw new HttpError(429, 'Too many attempts. Please try again later.');
  };
}

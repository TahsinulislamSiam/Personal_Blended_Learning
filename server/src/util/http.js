/** Small helpers so every route answers with the same JSON envelope. */

export function ok(res, data, status = 200) {
  return res.status(status).json({ data });
}

export function fail(res, status, message, extra = {}) {
  return res.status(status).json({ error: message, ...extra });
}

/** Wrap an async handler so a thrown error reaches the Express error handler. */
export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

/** Turn a Zod error into a flat, human-readable list. */
export function zodMessage(error) {
  const first = error.issues?.[0];
  if (!first) return 'Please check the details you entered.';
  const field = first.path.join('.');
  return field ? `${field}: ${first.message}` : first.message;
}

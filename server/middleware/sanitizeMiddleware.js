function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Recursively strips MongoDB operator keys (starting with '$' or containing '.')
 * in place so Express 5 read-only req.query/req.params getters remain safe.
 */
function sanitizeObjectInPlace(target) {
  if (Array.isArray(target)) {
    for (const item of target) {
      sanitizeObjectInPlace(item);
    }
    return;
  }

  if (!isPlainObject(target)) return;

  for (const key of Object.keys(target)) {
    if (key.startsWith('$') || key.includes('.')) {
      delete target[key];
      continue;
    }
    sanitizeObjectInPlace(target[key]);
  }
}

/**
 * Express middleware preventing NoSQL operator injection across body, query, and params.
 */
function sanitizeMiddleware(req, res, next) {
  if (req.body) sanitizeObjectInPlace(req.body);
  if (req.query) sanitizeObjectInPlace(req.query);
  if (req.params) sanitizeObjectInPlace(req.params);
  next();
}

module.exports = sanitizeMiddleware;


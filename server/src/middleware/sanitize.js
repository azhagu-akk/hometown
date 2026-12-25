/**
 * Express 5-safe NoSQL injection & basic XSS control-character sanitizer.
 * Note: Express 5 exposes req.query as a getter; we mutate nested objects cleanly without reassigning req.query.
 */
function sanitizeObject(target) {
  if (!target || typeof target !== 'object') return target;

  if (Array.isArray(target)) {
    for (let i = 0; i < target.length; i += 1) {
      if (typeof target[i] === 'string') {
        target[i] = stripDangerousStrings(target[i]);
      } else if (typeof target[i] === 'object' && target[i] !== null) {
        sanitizeObject(target[i]);
      }
    }
    return target;
  }

  for (const key of Object.keys(target)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
      delete target[key];
      continue;
    }
    const val = target[key];
    if (typeof val === 'string') {
      target[key] = stripDangerousStrings(val);
    } else if (typeof val === 'object' && val !== null) {
      sanitizeObject(val);
    }
  }
  return target;
}

function stripDangerousStrings(str) {
  // Strip null bytes and neutralize raw <script> tags
  return str
    .replace(/\0/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }
  if (req.params && typeof req.params === 'object') {
    sanitizeObject(req.params);
  }
  if (req.query && typeof req.query === 'object') {
    sanitizeObject(req.query);
  }
  next();
}

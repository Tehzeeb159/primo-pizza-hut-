export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const badRequest = (msg) => new HttpError(400, msg);

export function text(value, field, { max = 100, required = true } = {}) {
  if (value === undefined || value === null || String(value).trim() === '') {
    if (required) throw badRequest(`${field} is required`);
    return '';
  }
  if (typeof value !== 'string' && typeof value !== 'number') throw badRequest(`${field} must be text`);
  const s = String(value).trim();
  if (s.length > max) throw badRequest(`${field} must be at most ${max} characters`);
  return s;
}

/** Money in PKR. Returns a number rounded to 2 decimals, or null when allowNull and empty. */
export function money(value, field, { allowNull = false, max = 100000000 } = {}) {
  if (value === undefined || value === null || value === '') {
    if (allowNull) return null;
    throw badRequest(`${field} is required`);
  }
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw badRequest(`${field} must be a positive number`);
  if (n > max) throw badRequest(`${field} is too large`);
  return Math.round(n * 100) / 100;
}

export function integer(value, field, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) throw badRequest(`${field} must be a whole number between ${min} and ${max}`);
  return n;
}

export function oneOf(value, field, allowed) {
  if (!allowed.includes(value)) throw badRequest(`${field} must be one of: ${allowed.join(', ')}`);
  return value;
}

export function bool(value) {
  return value === true || value === 'true';
}

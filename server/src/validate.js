const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(s) {
  return typeof s === 'string' && EMAIL_RE.test(s);
}

function isValidPassword(s) {
  return typeof s === 'string' && s.length >= 8;
}

module.exports = { isValidEmail, isValidPassword };

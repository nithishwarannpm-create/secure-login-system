// utils/passwordPolicy.js
// Centralized strong-password policy used by both register and reset-password flows.

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,64}$/;

const PASSWORD_POLICY_MESSAGE =
  'Password must be 8-64 characters and include at least one uppercase letter, ' +
  'one lowercase letter, one number, and one special character.';

function isStrongPassword(password) {
  return typeof password === 'string' && PASSWORD_REGEX.test(password);
}

module.exports = { isStrongPassword, PASSWORD_REGEX, PASSWORD_POLICY_MESSAGE };

// utils/generateToken.js
const crypto = require('crypto');

/**
 * Generates a cryptographically secure random token (hex string).
 * Used for email verification tokens and password reset tokens.
 */
function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

module.exports = generateToken;

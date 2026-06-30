// models/userModel.js
// All queries use parameterized placeholders (?) -> protects against SQL Injection.

const db = require('../config/db');

const UserModel = {
  async create({ fullname, username, email, passwordHash, verificationToken }) {
    const [result] = await db.execute(
      `INSERT INTO users (fullname, username, email, password_hash, verification_token, email_verified)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [fullname, username, email, passwordHash, verificationToken, verificationToken ? 0 : 1]
    );
    return result.insertId;
  },

  async findByEmail(email) {
    const [rows] = await db.execute('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    return rows[0] || null;
  },

  async findByUsername(username) {
    const [rows] = await db.execute('SELECT * FROM users WHERE username = ? LIMIT 1', [username]);
    return rows[0] || null;
  },

  async findByEmailOrUsername(identifier) {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE email = ? OR username = ? LIMIT 1',
      [identifier, identifier]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await db.execute('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    return rows[0] || null;
  },

  async findByVerificationToken(token) {
    const [rows] = await db.execute(
      'SELECT * FROM users WHERE verification_token = ? LIMIT 1',
      [token]
    );
    return rows[0] || null;
  },

  async verifyEmail(userId) {
    await db.execute(
      'UPDATE users SET email_verified = 1, verification_token = NULL WHERE id = ?',
      [userId]
    );
  },

  async updatePassword(userId, passwordHash) {
    await db.execute(
      'UPDATE users SET password_hash = ?, failed_attempts = 0, account_locked_until = NULL WHERE id = ?',
      [passwordHash, userId]
    );
  },

  async incrementFailedAttempts(userId) {
    await db.execute(
      'UPDATE users SET failed_attempts = failed_attempts + 1 WHERE id = ?',
      [userId]
    );
  },

  async resetFailedAttempts(userId) {
    await db.execute(
      'UPDATE users SET failed_attempts = 0, account_locked_until = NULL WHERE id = ?',
      [userId]
    );
  },

  async lockAccount(userId, lockUntilDate) {
    await db.execute(
      'UPDATE users SET account_locked_until = ? WHERE id = ?',
      [lockUntilDate, userId]
    );
  },

  async setTwoFactorSecret(userId, secret) {
    await db.execute('UPDATE users SET secret_key = ? WHERE id = ?', [secret, userId]);
  },

  async enableTwoFactor(userId) {
    await db.execute('UPDATE users SET two_factor_enabled = 1 WHERE id = ?', [userId]);
  },

  async disableTwoFactor(userId) {
    await db.execute(
      'UPDATE users SET two_factor_enabled = 0, secret_key = NULL WHERE id = ?',
      [userId]
    );
  }
};

module.exports = UserModel;

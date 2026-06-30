// models/passwordResetModel.js
const db = require('../config/db');

const PasswordResetModel = {
  async create(userId, token, expiresAt) {
    const [result] = await db.execute(
      'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
      [userId, token, expiresAt]
    );
    return result.insertId;
  },

  async findValidToken(token) {
    const [rows] = await db.execute(
      `SELECT * FROM password_reset_tokens
       WHERE token = ? AND used = 0 AND expires_at > NOW()
       LIMIT 1`,
      [token]
    );
    return rows[0] || null;
  },

  async markUsed(id) {
    await db.execute('UPDATE password_reset_tokens SET used = 1 WHERE id = ?', [id]);
  },

  async invalidateAllForUser(userId) {
    await db.execute(
      'UPDATE password_reset_tokens SET used = 1 WHERE user_id = ? AND used = 0',
      [userId]
    );
  }
};

module.exports = PasswordResetModel;

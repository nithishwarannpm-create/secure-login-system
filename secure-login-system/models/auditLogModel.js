// models/auditLogModel.js
const db = require('../config/db');

const AuditLogModel = {
  async log({ userId = null, usernameAttempted = null, eventType, ipAddress, userAgent, details = null }) {
    await db.execute(
      `INSERT INTO audit_logs (user_id, username_attempted, event_type, ip_address, user_agent, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, usernameAttempted, eventType, ipAddress, userAgent, details]
    );
  },

  async getRecentForUser(userId, limit = 10) {
    const [rows] = await db.execute(
      `SELECT * FROM audit_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
      [userId, limit]
    );
    return rows;
  }
};

module.exports = AuditLogModel;

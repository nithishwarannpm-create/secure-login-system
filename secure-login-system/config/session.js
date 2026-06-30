// config/session.js
// Configures express-session to store sessions in MySQL instead of memory,
// so sessions survive server restarts and scale across instances.

const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
require('dotenv').config();

const sessionStore = new MySQLStore({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  clearExpired: true,
  checkExpirationInterval: 900000, // 15 minutes
  expiration: Number(process.env.SESSION_MAX_AGE_MS) || 3600000
});

const sessionMiddleware = session({
  key: 'sid', // custom cookie name (avoid default 'connect.sid' fingerprinting)
  secret: process.env.SESSION_SECRET,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  rolling: true, // reset maxAge / expiry on every response (sliding session timeout)
  cookie: {
    httpOnly: true, // not accessible via JS -> mitigates XSS cookie theft
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'lax', // CSRF mitigation
    maxAge: Number(process.env.SESSION_MAX_AGE_MS) || 3600000
  }
});

module.exports = sessionMiddleware;

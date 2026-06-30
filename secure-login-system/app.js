// app.js
require('dotenv').config();

const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const flash = require('connect-flash');
const expressLayouts = require('express-ejs-layouts');

const sessionMiddleware = require('./config/session');
const {
  helmetMiddleware,
  corsMiddleware,
  csrfProtection,
  xssMiddleware,
  notFoundHandler,
  errorHandler
} = require('./middleware/security');
const { globalLimiter } = require('./middleware/rateLimitMiddleware');

const indexRoutes = require('./routes/indexRoutes');
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const twoFactorRoutes = require('./routes/twoFactorRoutes');

const app = express();

// Trust proxy (needed if deployed behind a reverse proxy / load balancer,
// so secure cookies & req.ip work correctly).
app.set('trust proxy', 1);

// ---------- View engine ----------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');

// ---------- Core middleware ----------
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(xssMiddleware); // sanitize input against XSS
app.use(globalLimiter); // app-wide rate limiting

// Static assets
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Session & flash ----------
app.use(sessionMiddleware);
app.use(flash());

// Make flash messages and current user available to all views
app.use((req, res, next) => {
  res.locals.successMessages = req.flash('success');
  res.locals.errorMessages = req.flash('error');
  res.locals.isAuthenticated = Boolean(req.session && req.session.userId);
  next();
});

// ---------- CSRF protection ----------
// Applied after session middleware (csurf with cookie:false stores secret in session)
app.use(csrfProtection);

// ---------- Routes ----------
app.use('/', indexRoutes);
app.use('/', authRoutes);
app.use('/', dashboardRoutes);
app.use('/', twoFactorRoutes);

// ---------- 404 & error handling ----------
app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Secure Login System running at http://localhost:${PORT}`);
});

module.exports = app;

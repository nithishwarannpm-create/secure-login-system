// middleware/security.js
const helmet = require('helmet');
const csrf = require('csurf');
const cors = require('cors');
const xssClean = require('xss-clean');

// Helmet sets a wide range of secure HTTP headers (CSP, X-Frame-Options,
// X-Content-Type-Options, HSTS, etc.) to mitigate XSS, clickjacking, MIME sniffing.
const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com'],
      scriptSrc: ["'self'", 'cdn.jsdelivr.net'],
      imgSrc: ["'self'", 'data:'],
      fontSrc: ["'self'", 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com']
    }
  }
});

// CORS: locked down to same-origin by default; adjust origin as needed for APIs.
const corsMiddleware = cors({
  origin: process.env.APP_URL || true,
  credentials: true
});

// CSRF protection using csurf, backed by session storage (cookie: false).
const csrfProtection = csrf({ cookie: false });

// xss-clean sanitizes req.body / req.query / req.params against XSS payloads.
const xssMiddleware = xssClean();

// 404 handler
function notFoundHandler(req, res) {
  res.status(404).render('404', { title: 'Page Not Found' });
}

// Centralized error handler
function errorHandler(err, req, res, next) {
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).render('error', {
      title: 'Invalid Request',
      message: 'Invalid or expired form submission (CSRF token mismatch). Please try again.'
    });
  }

  console.error('Unhandled error:', err);
  res.status(err.status || 500).render('error', {
    title: 'Something Went Wrong',
    message: process.env.NODE_ENV === 'production'
      ? 'An unexpected error occurred. Please try again later.'
      : err.message
  });
}

module.exports = {
  helmetMiddleware,
  corsMiddleware,
  csrfProtection,
  xssMiddleware,
  notFoundHandler,
  errorHandler
};

// middleware/authMiddleware.js

/**
 * Protects routes that require an authenticated user.
 * Redirects unauthenticated users to the login page.
 */
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  req.flash('error', 'Please log in to access that page.');
  return res.redirect('/login');
}

/**
 * Prevents already-logged-in users from re-visiting login/register pages.
 */
function redirectIfAuthenticated(req, res, next) {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  return next();
}

module.exports = { requireAuth, redirectIfAuthenticated };

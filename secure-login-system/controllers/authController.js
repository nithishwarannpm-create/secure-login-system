// controllers/authController.js
const asyncHandler = require('../utils/asyncHandler');
const AuthService = require('../services/authService');
const TwoFactorService = require('../services/twoFactorService');
const UserModel = require('../models/userModel');
const AuditLogModel = require('../models/auditLogModel');

const AuthController = {
  showRegister: (req, res) => {
    res.render('register', { title: 'Register', csrfToken: req.csrfToken() });
  },

  register: asyncHandler(async (req, res) => {
    const { fullname, username, email, password } = req.body;
    try {
      await AuthService.register({ fullname, username, email, password });
      req.flash('success', 'Account created! Please check your email to verify your account before logging in.');
      return res.redirect('/login');
    } catch (err) {
      req.flash('error', err.message);
      return res.redirect('/register');
    }
  }),

  showLogin: (req, res) => {
    res.render('login', { title: 'Login', csrfToken: req.csrfToken() });
  },

  login: asyncHandler(async (req, res) => {
    const { identifier, password, rememberMe } = req.body;
    const ip = req.ip;
    const userAgent = req.headers['user-agent'];

    try {
      const user = await AuthService.login({ identifier, password, ip, userAgent });

      // If 2FA is enabled, don't fully log in yet — stash a pending login
      // in the session and redirect to OTP verification.
      if (user.two_factor_enabled) {
        req.session.pending2faUserId = user.id;
        return res.redirect('/2fa/verify');
      }

      req.session.regenerate((err) => {
        if (err) {
          req.flash('error', 'Something went wrong. Please try again.');
          return res.redirect('/login');
        }
        req.session.userId = user.id;
        req.session.username = user.username;

        if (rememberMe) {
          // Extend cookie lifetime to 30 days for "remember me"
          req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
        }

        return res.redirect('/dashboard');
      });
    } catch (err) {
      req.flash('error', err.message);
      return res.redirect('/login');
    }
  }),

  logout: (req, res) => {
    const userId = req.session.userId;
    req.session.destroy(async (err) => {
      if (userId) {
        await AuditLogModel.log({
          userId,
          eventType: 'LOGOUT',
          ipAddress: req.ip,
          userAgent: req.headers['user-agent']
        });
      }
      res.clearCookie('sid');
      res.redirect('/login');
    });
  },

  verifyEmail: asyncHandler(async (req, res) => {
    try {
      await AuthService.verifyEmail(req.params.token);
      req.flash('success', 'Your email has been verified. You can now log in.');
    } catch (err) {
      req.flash('error', err.message);
    }
    res.redirect('/login');
  }),

  showForgotPassword: (req, res) => {
    res.render('forgot-password', { title: 'Forgot Password', csrfToken: req.csrfToken() });
  },

  forgotPassword: asyncHandler(async (req, res) => {
    const { email } = req.body;
    await AuthService.requestPasswordReset(email);
    // Always show the same message — prevents user enumeration.
    req.flash('success', 'If an account with that email exists, a password reset link has been sent.');
    res.redirect('/forgot-password');
  }),

  showResetPassword: (req, res) => {
    res.render('reset-password', {
      title: 'Reset Password',
      token: req.params.token,
      csrfToken: req.csrfToken()
    });
  },

  resetPassword: asyncHandler(async (req, res) => {
    const { token } = req.params;
    const { password } = req.body;
    try {
      await AuthService.resetPassword(token, password);
      req.flash('success', 'Your password has been reset. Please log in.');
      return res.redirect('/login');
    } catch (err) {
      req.flash('error', err.message);
      return res.redirect(`/reset-password/${token}`);
    }
  }),

  // ---- 2FA challenge during login ----
  show2faVerify: (req, res) => {
    if (!req.session.pending2faUserId) {
      return res.redirect('/login');
    }
    res.render('2fa-verify', { title: 'Two-Factor Verification', csrfToken: req.csrfToken() });
  },

  verify2faLogin: asyncHandler(async (req, res) => {
    const pendingUserId = req.session.pending2faUserId;
    if (!pendingUserId) {
      return res.redirect('/login');
    }

    const user = await UserModel.findById(pendingUserId);
    const { token } = req.body;
    const isValid = user && user.secret_key && TwoFactorService.verifyToken(user.secret_key, token);

    if (!isValid) {
      req.flash('error', 'Invalid authentication code. Please try again.');
      return res.redirect('/2fa/verify');
    }

    delete req.session.pending2faUserId;
    req.session.regenerate((err) => {
      if (err) {
        req.flash('error', 'Something went wrong. Please try again.');
        return res.redirect('/login');
      }
      req.session.userId = user.id;
      req.session.username = user.username;
      res.redirect('/dashboard');
    });
  })
};

module.exports = AuthController;

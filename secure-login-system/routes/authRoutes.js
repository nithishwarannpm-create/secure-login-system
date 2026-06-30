// routes/authRoutes.js
const express = require('express');
const router = express.Router();

const AuthController = require('../controllers/authController');
const { redirectIfAuthenticated, requireAuth } = require('../middleware/authMiddleware');
const { loginLimiter, registerLimiter, forgotPasswordLimiter } = require('../middleware/rateLimitMiddleware');
const {
  handleValidationErrors,
  registerValidationRules,
  loginValidationRules,
  forgotPasswordValidationRules,
  resetPasswordValidationRules
} = require('../middleware/validators');

router.get('/register', redirectIfAuthenticated, AuthController.showRegister);
router.post(
  '/register',
  redirectIfAuthenticated,
  registerLimiter,
  registerValidationRules,
  handleValidationErrors,
  AuthController.register
);

router.get('/login', redirectIfAuthenticated, AuthController.showLogin);
router.post(
  '/login',
  redirectIfAuthenticated,
  loginLimiter,
  loginValidationRules,
  handleValidationErrors,
  AuthController.login
);

router.post('/logout', requireAuth, AuthController.logout);

router.get('/verify-email/:token', AuthController.verifyEmail);

router.get('/forgot-password', redirectIfAuthenticated, AuthController.showForgotPassword);
router.post(
  '/forgot-password',
  redirectIfAuthenticated,
  forgotPasswordLimiter,
  forgotPasswordValidationRules,
  handleValidationErrors,
  AuthController.forgotPassword
);

router.get('/reset-password/:token', redirectIfAuthenticated, AuthController.showResetPassword);
router.post(
  '/reset-password/:token',
  redirectIfAuthenticated,
  resetPasswordValidationRules,
  handleValidationErrors,
  AuthController.resetPassword
);

// 2FA challenge during login (separate from account 2FA management)
router.get('/2fa/verify', AuthController.show2faVerify);
router.post('/2fa/verify', loginLimiter, AuthController.verify2faLogin);

module.exports = router;

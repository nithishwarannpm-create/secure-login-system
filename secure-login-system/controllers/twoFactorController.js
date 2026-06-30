// controllers/twoFactorController.js
const asyncHandler = require('../utils/asyncHandler');
const UserModel = require('../models/userModel');
const TwoFactorService = require('../services/twoFactorService');

const TwoFactorController = {
  showSetup: asyncHandler(async (req, res) => {
    const user = await UserModel.findById(req.session.userId);
    const { secret, qrCodeDataUrl } = await TwoFactorService.generateSecret(user);
    res.render('2fa-setup', {
      title: 'Set Up Two-Factor Authentication',
      secret,
      qrCodeDataUrl,
      csrfToken: req.csrfToken()
    });
  }),

  confirmSetup: asyncHandler(async (req, res) => {
    const user = await UserModel.findById(req.session.userId);
    const { token } = req.body;

    const isValid = user.secret_key && TwoFactorService.verifyToken(user.secret_key, token);
    if (!isValid) {
      req.flash('error', 'Invalid code. Please scan the QR code again and try once more.');
      return res.redirect('/2fa/setup');
    }

    await TwoFactorService.enable(user.id);
    req.flash('success', 'Two-factor authentication has been enabled on your account.');
    res.redirect('/dashboard');
  }),

  disable: asyncHandler(async (req, res) => {
    await TwoFactorService.disable(req.session.userId);
    req.flash('success', 'Two-factor authentication has been disabled.');
    res.redirect('/dashboard');
  })
};

module.exports = TwoFactorController;

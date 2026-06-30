// services/twoFactorService.js
const speakeasy = require('speakeasy');
const qrcode = require('qrcode');
const UserModel = require('../models/userModel');

const TwoFactorService = {
  /**
   * Generates a new TOTP secret for the user and a QR code data URL
   * that can be scanned by Google Authenticator / Authy.
   */
  async generateSecret(user) {
    const secret = speakeasy.generateSecret({
      name: `SecureLoginSystem (${user.email})`,
      length: 20
    });

    await UserModel.setTwoFactorSecret(user.id, secret.base32);

    const qrCodeDataUrl = await qrcode.toDataURL(secret.otpauth_url);
    return { secret: secret.base32, qrCodeDataUrl };
  },

  async enable(userId) {
    await UserModel.enableTwoFactor(userId);
  },

  async disable(userId) {
    await UserModel.disableTwoFactor(userId);
  },

  /**
   * Verifies a 6-digit OTP code against the user's stored secret.
   * Allows 1 time-step of drift (±30s) for clock skew tolerance.
   */
  verifyToken(secret, token) {
    return speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 1
    });
  }
};

module.exports = TwoFactorService;

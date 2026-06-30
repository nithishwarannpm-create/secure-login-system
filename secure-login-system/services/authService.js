// services/authService.js
const bcrypt = require('bcrypt');
require('dotenv').config();

const UserModel = require('../models/userModel');
const PasswordResetModel = require('../models/passwordResetModel');
const AuditLogModel = require('../models/auditLogModel');
const generateToken = require('../utils/generateToken');
const { sendMail } = require('../config/mailer');

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;
const MAX_FAILED_ATTEMPTS = Number(process.env.MAX_FAILED_LOGIN_ATTEMPTS) || 5;
const LOCK_TIME_MS = Number(process.env.ACCOUNT_LOCK_TIME_MS) || 15 * 60 * 1000;
const RESET_TOKEN_EXPIRY_MS = Number(process.env.PASSWORD_RESET_TOKEN_EXPIRY_MS) || 15 * 60 * 1000;

const AuthService = {
  /**
   * Registers a new user. Emails are required to be unique; passwords are hashed
   * with bcrypt before being persisted. An email verification token is generated.
   */
  async register({ fullname, username, email, password }) {
    const existingEmail = await UserModel.findByEmail(email);
    if (existingEmail) {
      const err = new Error('An account with this email already exists.');
      err.field = 'email';
      throw err;
    }

    const existingUsername = await UserModel.findByUsername(username);
    if (existingUsername) {
      const err = new Error('This username is already taken.');
      err.field = 'username';
      throw err;
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const verificationToken = generateToken();

    const userId = await UserModel.create({
      fullname,
      username,
      email,
      passwordHash,
      verificationToken
    });

    const verifyUrl = `${process.env.APP_URL}/verify-email/${verificationToken}`;
    await sendMail({
      to: email,
      subject: 'Verify your email address',
      text: `Welcome ${fullname}! Please verify your email by visiting: ${verifyUrl}`,
      html: `<p>Welcome <b>${fullname}</b>!</p><p>Please verify your email by clicking the link below:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`
    });

    return userId;
  },

  /**
   * Attempts to authenticate a user by email/username + password.
   * Implements account lockout after repeated failures and generic error
   * messages to prevent user enumeration.
   */
  async login({ identifier, password, ip, userAgent }) {
    const genericError = new Error('Invalid email/username or password.');

    const user = await UserModel.findByEmailOrUsername(identifier);

    if (!user) {
      await AuditLogModel.log({
        usernameAttempted: identifier,
        eventType: 'LOGIN_FAILED',
        ipAddress: ip,
        userAgent,
        details: 'No matching account'
      });
      throw genericError; // do not reveal whether the account exists
    }

    // Check if account is currently locked
    if (user.account_locked_until && new Date(user.account_locked_until) > new Date()) {
      await AuditLogModel.log({
        userId: user.id,
        usernameAttempted: identifier,
        eventType: 'LOGIN_BLOCKED_LOCKED',
        ipAddress: ip,
        userAgent
      });
      const lockedErr = new Error(
        'This account is temporarily locked due to multiple failed login attempts. Please try again later or reset your password.'
      );
      lockedErr.locked = true;
      throw lockedErr;
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatches) {
      await UserModel.incrementFailedAttempts(user.id);
      const updatedAttempts = user.failed_attempts + 1;

      if (updatedAttempts >= MAX_FAILED_ATTEMPTS) {
        const lockUntil = new Date(Date.now() + LOCK_TIME_MS);
        await UserModel.lockAccount(user.id, lockUntil);
        await AuditLogModel.log({
          userId: user.id,
          usernameAttempted: identifier,
          eventType: 'ACCOUNT_LOCKED',
          ipAddress: ip,
          userAgent,
          details: `Locked until ${lockUntil.toISOString()}`
        });
      } else {
        await AuditLogModel.log({
          userId: user.id,
          usernameAttempted: identifier,
          eventType: 'LOGIN_FAILED',
          ipAddress: ip,
          userAgent,
          details: `Attempt ${updatedAttempts}/${MAX_FAILED_ATTEMPTS}`
        });
      }
      throw genericError;
    }

    // Successful password check -> reset failed attempts
    await UserModel.resetFailedAttempts(user.id);
    await AuditLogModel.log({
      userId: user.id,
      usernameAttempted: identifier,
      eventType: 'LOGIN_SUCCESS',
      ipAddress: ip,
      userAgent
    });

    return user;
  },

  /**
   * Generates a secure, time-limited password reset token for the given email.
   * Always resolves without throwing (even if the email doesn't exist) to
   * prevent user enumeration via the forgot-password form.
   */
  async requestPasswordReset(email) {
    const user = await UserModel.findByEmail(email);
    if (!user) {
      return; // silently ignore — do not reveal account existence
    }

    await PasswordResetModel.invalidateAllForUser(user.id);

    const token = generateToken();
    const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MS);
    await PasswordResetModel.create(user.id, token, expiresAt);

    const resetUrl = `${process.env.APP_URL}/reset-password/${token}`;
    await sendMail({
      to: user.email,
      subject: 'Password Reset Request',
      text: `Reset your password using this link (valid for 15 minutes): ${resetUrl}`,
      html: `<p>You requested a password reset.</p><p>This link is valid for 15 minutes:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>If you did not request this, you can safely ignore this email.</p>`
    });
  },

  async resetPassword(token, newPassword) {
    const resetRecord = await PasswordResetModel.findValidToken(token);
    if (!resetRecord) {
      const err = new Error('This password reset link is invalid or has expired.');
      throw err;
    }

    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await UserModel.updatePassword(resetRecord.user_id, passwordHash);
    await PasswordResetModel.markUsed(resetRecord.id);

    return resetRecord.user_id;
  },

  async verifyEmail(token) {
    const user = await UserModel.findByVerificationToken(token);
    if (!user) {
      const err = new Error('Invalid or expired verification link.');
      throw err;
    }
    await UserModel.verifyEmail(user.id);
    return user;
  }
};

module.exports = AuthService;

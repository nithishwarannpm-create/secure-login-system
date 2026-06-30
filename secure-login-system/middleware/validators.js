// middleware/validators.js
const { body, validationResult } = require('express-validator');
const { PASSWORD_REGEX, PASSWORD_POLICY_MESSAGE } = require('../utils/passwordPolicy');

// Collects express-validator errors and forwards them in a consistent shape.
function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg);
    req.flash('error', messages);
    return res.redirect('back');
  }
  next();
}

const registerValidationRules = [
  body('fullname')
    .trim()
    .notEmpty().withMessage('Full name is required.')
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be 2-100 characters.')
    .matches(/^[a-zA-Z\s'.-]+$/).withMessage('Full name contains invalid characters.')
    .escape(),
  body('username')
    .trim()
    .notEmpty().withMessage('Username is required.')
    .isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters.')
    .matches(/^[a-zA-Z0-9_]+$/).withMessage('Username can only contain letters, numbers, and underscores.')
    .escape(),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required.')
    .matches(PASSWORD_REGEX).withMessage(PASSWORD_POLICY_MESSAGE),
  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password.')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.')
];

const loginValidationRules = [
  body('identifier')
    .trim()
    .notEmpty().withMessage('Email or username is required.')
    .escape(),
  body('password')
    .notEmpty().withMessage('Password is required.')
];

const forgotPasswordValidationRules = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Please provide a valid email address.')
    .normalizeEmail()
];

const resetPasswordValidationRules = [
  body('password')
    .notEmpty().withMessage('Password is required.')
    .matches(PASSWORD_REGEX).withMessage(PASSWORD_POLICY_MESSAGE),
  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password.')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.')
];

module.exports = {
  handleValidationErrors,
  registerValidationRules,
  loginValidationRules,
  forgotPasswordValidationRules,
  resetPasswordValidationRules
};

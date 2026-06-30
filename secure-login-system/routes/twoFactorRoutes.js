// routes/twoFactorRoutes.js
const express = require('express');
const router = express.Router();

const TwoFactorController = require('../controllers/twoFactorController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/2fa/setup', requireAuth, TwoFactorController.showSetup);
router.post('/2fa/setup', requireAuth, TwoFactorController.confirmSetup);
router.post('/2fa/disable', requireAuth, TwoFactorController.disable);

module.exports = router;

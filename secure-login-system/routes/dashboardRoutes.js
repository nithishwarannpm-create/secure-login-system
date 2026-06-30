// routes/dashboardRoutes.js
const express = require('express');
const router = express.Router();

const DashboardController = require('../controllers/dashboardController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/dashboard', requireAuth, DashboardController.show);

module.exports = router;

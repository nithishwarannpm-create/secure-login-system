// controllers/dashboardController.js
const asyncHandler = require('../utils/asyncHandler');
const UserModel = require('../models/userModel');
const AuditLogModel = require('../models/auditLogModel');

const DashboardController = {
  show: asyncHandler(async (req, res) => {
    const user = await UserModel.findById(req.session.userId);
    if (!user) {
      req.session.destroy(() => {});
      return res.redirect('/login');
    }
    const recentActivity = await AuditLogModel.getRecentForUser(user.id, 8);
    res.render('dashboard', {
      title: 'Dashboard',
      user,
      recentActivity,
      csrfToken: req.csrfToken()
    });
  })
};

module.exports = DashboardController;

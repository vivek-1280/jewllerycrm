const express = require('express');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get user dashboard data
router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    
    const dashboardData = {
      user: user.toPublicJSON(),
      subscription: {
        plan: user.subscription.plan,
        status: user.subscription.status,
        currentPeriodEnd: user.subscription.currentPeriodEnd,
        cancelAtPeriodEnd: user.subscription.cancelAtPeriodEnd
      },
      stats: {
        // These would come from analytics if we were tracking usage
        totalLogins: 1,
        lastLogin: user.lastLoginAt,
        accountAge: Math.floor((Date.now() - user.createdAt) / (1000 * 60 * 60 * 24))
      }
    };

    res.json(dashboardData);

  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Server error fetching dashboard data' });
  }
});

module.exports = router;
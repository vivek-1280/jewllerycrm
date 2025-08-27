const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);
      
      if (!user) {
        return res.status(401).json({ error: 'Invalid token. User not found.' });
      }

      // Check if subscription is active for protected routes
      if (user.subscription.status !== 'active' && req.baseUrl !== '/api/subscriptions') {
        return res.status(403).json({ 
          error: 'Subscription required. Please update your subscription to continue.' 
        });
      }

      req.user = user;
      next();
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expired. Please login again.' });
      }
      return res.status(401).json({ error: 'Invalid token.' });
    }
    
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Server error during authentication.' });
  }
};

// Middleware to check subscription plan
const requireSubscription = (plans = ['basic', 'pro']) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (!plans.includes(req.user.subscription.plan)) {
      return res.status(403).json({ 
        error: `This feature requires a ${plans.join(' or ')} subscription.`,
        requiredPlans: plans,
        currentPlan: req.user.subscription.plan
      });
    }

    next();
  };
};

module.exports = {
  authMiddleware,
  requireSubscription
};
const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Subscription plans
const PLANS = {
  free: {
    name: 'Free',
    price: 0,
    features: ['Basic CRM', 'Up to 100 customers', 'Local data storage', 'Email support'],
    limits: {
      customers: 100,
      products: 50,
      transactions: 500
    }
  },
  basic: {
    name: 'Basic',
    price: 29,
    stripePriceId: 'price_basic_monthly', // Replace with actual Stripe price ID
    features: ['Everything in Free', 'Up to 1,000 customers', 'Advanced reporting', 'Priority support'],
    limits: {
      customers: 1000,
      products: 500,
      transactions: 5000
    }
  },
  pro: {
    name: 'Pro',
    price: 79,
    stripePriceId: 'price_pro_monthly', // Replace with actual Stripe price ID
    features: ['Everything in Basic', 'Unlimited customers', 'Custom reports', 'Phone support', 'API access'],
    limits: {
      customers: -1, // unlimited
      products: -1,
      transactions: -1
    }
  }
};

// Get all plans
router.get('/plans', (req, res) => {
  res.json({
    plans: PLANS
  });
});

// Get current subscription
router.get('/current', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    
    res.json({
      subscription: {
        plan: user.subscription.plan,
        status: user.subscription.status,
        currentPeriodEnd: user.subscription.currentPeriodEnd,
        cancelAtPeriodEnd: user.subscription.cancelAtPeriodEnd
      },
      planDetails: PLANS[user.subscription.plan]
    });
    
  } catch (error) {
    console.error('Get subscription error:', error);
    res.status(500).json({ error: 'Server error fetching subscription' });
  }
});

// Create checkout session
router.post('/create-checkout-session', authMiddleware, async (req, res) => {
  try {
    const { planId } = req.body;
    const user = req.user;

    if (!PLANS[planId] || planId === 'free') {
      return res.status(400).json({ error: 'Invalid plan selected' });
    }

    const plan = PLANS[planId];

    // Create or get Stripe customer
    let customerId = user.subscription.stripeCustomerId;
    
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: {
          userId: user._id.toString()
        }
      });
      customerId = customer.id;
      
      // Update user with Stripe customer ID
      user.subscription.stripeCustomerId = customerId;
      await user.save();
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: plan.stripePriceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${req.headers.origin}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${req.headers.origin}/pricing`,
      metadata: {
        userId: user._id.toString(),
        planId: planId
      }
    });

    res.json({
      sessionId: session.id,
      url: session.url
    });

  } catch (error) {
    console.error('Checkout session error:', error);
    res.status(500).json({ error: 'Server error creating checkout session' });
  }
});

// Handle successful subscription (called by Stripe webhook)
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object);
        break;
      
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object);
        break;
      
      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object);
        break;
      
      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
    
  } catch (error) {
    console.error('Webhook handler error:', error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
});

// Cancel subscription
router.post('/cancel', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    
    if (!user.subscription.stripeSubscriptionId) {
      return res.status(400).json({ error: 'No active subscription found' });
    }

    // Cancel at period end to allow user to use until billing cycle ends
    await stripe.subscriptions.update(user.subscription.stripeSubscriptionId, {
      cancel_at_period_end: true
    });

    user.subscription.cancelAtPeriodEnd = true;
    await user.save();

    res.json({ 
      message: 'Subscription will be cancelled at the end of the current billing period',
      subscription: {
        plan: user.subscription.plan,
        status: user.subscription.status,
        currentPeriodEnd: user.subscription.currentPeriodEnd,
        cancelAtPeriodEnd: user.subscription.cancelAtPeriodEnd
      }
    });

  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: 'Server error cancelling subscription' });
  }
});

// Webhook handlers
async function handleCheckoutCompleted(session) {
  const userId = session.metadata.userId;
  const planId = session.metadata.planId;
  
  const user = await User.findById(userId);
  if (!user) return;

  // Get subscription details from Stripe
  const subscription = await stripe.subscriptions.retrieve(session.subscription);
  
  user.subscription.plan = planId;
  user.subscription.status = 'active';
  user.subscription.stripeSubscriptionId = subscription.id;
  user.subscription.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
  user.subscription.cancelAtPeriodEnd = false;
  
  await user.save();
}

async function handleSubscriptionUpdated(subscription) {
  const user = await User.findOne({ 
    'subscription.stripeSubscriptionId': subscription.id 
  });
  
  if (!user) return;

  user.subscription.status = subscription.status;
  user.subscription.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
  user.subscription.cancelAtPeriodEnd = subscription.cancel_at_period_end;
  
  await user.save();
}

async function handleSubscriptionDeleted(subscription) {
  const user = await User.findOne({ 
    'subscription.stripeSubscriptionId': subscription.id 
  });
  
  if (!user) return;

  user.subscription.plan = 'free';
  user.subscription.status = 'cancelled';
  user.subscription.stripeSubscriptionId = null;
  user.subscription.currentPeriodEnd = null;
  user.subscription.cancelAtPeriodEnd = false;
  
  await user.save();
}

async function handlePaymentFailed(invoice) {
  const user = await User.findOne({ 
    'subscription.stripeCustomerId': invoice.customer 
  });
  
  if (!user) return;

  user.subscription.status = 'past_due';
  await user.save();
}

module.exports = router;
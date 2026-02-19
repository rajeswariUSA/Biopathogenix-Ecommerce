import { loadStripe, Stripe } from '@stripe/stripe-js';

// Load Stripe publishable key from environment variables
// Get your key from: https://dashboard.stripe.com/apikeys
const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';

let stripePromise: Promise<Stripe | null>;

export const getStripe = () => {
  if (!stripePromise) {
    stripePromise = loadStripe(stripePublishableKey);
  }
  return stripePromise;
};

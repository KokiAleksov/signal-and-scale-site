import Stripe from "stripe";

let client: Stripe | null = null;

/**
 * The Stripe client, created on first use so the build never needs the key.
 * STRIPE_SECRET_KEY is secret: set it only in the host's environment settings.
 */
export function stripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
    client = new Stripe(key);
  }
  return client;
}

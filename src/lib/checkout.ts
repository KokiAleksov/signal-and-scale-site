import type { Edition } from "@/content/site";

/**
 * Payments run through Polar (polar.sh), which sells the book as merchant of
 * record: its checkout takes the card payment (through Stripe), charges VAT,
 * and emails the buyer a download link for the file attached to the product.
 *
 * Each edition's Polar product id comes from an environment variable, so no
 * ids or keys live in this public repository.
 */
const productEnvVar: Record<Edition["id"], string> = {
  "quick-start": "POLAR_PRODUCT_QUICK_START",
  field: "POLAR_PRODUCT_FIELD",
  master: "POLAR_PRODUCT_MASTER",
};

export function polarProductId(editionId: Edition["id"]): string | undefined {
  return process.env[productEnvVar[editionId]]?.trim() || undefined;
}

/**
 * True when the edition has a Polar product, so its buy button is shown.
 * Read when the page is built. Product ids are not secret; the access token
 * is only needed by the checkout route when someone clicks buy.
 */
export function canCheckout(editionId: Edition["id"]): boolean {
  return Boolean(polarProductId(editionId));
}

/** "sandbox" for test payments, anything else (or unset) for real ones. */
export function polarEnvironment(): "sandbox" | "production" {
  return process.env.POLAR_ENV === "sandbox" ? "sandbox" : "production";
}

export function checkoutPath(editionId: Edition["id"]): string {
  return `/checkout/${editionId}`;
}

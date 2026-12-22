import type Stripe from "stripe";

import { findEdition } from "@/lib/checkout";
import { sendBookEmail } from "@/lib/book-email";
import { createDownloadToken } from "@/lib/download-token";
import { siteUrl } from "@/lib/site-url";
import { stripe } from "@/lib/stripe";

/**
 * Stripe calls this after each payment. When a checkout is paid, the buyer is
 * emailed a signed download link for their edition.
 *
 * Card payments are paid at "checkout.session.completed". Slower methods (bank
 * debits) finish later with "checkout.session.async_payment_succeeded".
 * If sending fails, the 500 response makes Stripe retry for up to three days.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) {
    return new Response("Webhook not configured or unsigned", { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await request.text(), signature, secret);
  } catch (error) {
    console.error("Rejected a Stripe webhook with a bad signature", error);
    return new Response("Bad signature", { status: 400 });
  }

  const paid =
    (event.type === "checkout.session.completed" && event.data.object.payment_status === "paid") ||
    event.type === "checkout.session.async_payment_succeeded";

  if (!paid) return Response.json({ received: true, ignored: event.type });

  const session = event.data.object as Stripe.Checkout.Session;
  const edition = findEdition(session.metadata?.edition);
  const email = session.customer_details?.email;

  if (!edition || !email) {
    console.error(`Paid checkout ${session.id} has no edition or email; deliver it by hand`);
    return Response.json({ received: true, delivered: false });
  }

  try {
    await sendBookEmail({
      to: email,
      name: session.customer_details?.name ?? null,
      edition,
      downloadUrl: `${siteUrl}/download/${createDownloadToken(edition.id, session.id)}`,
    });
  } catch (error) {
    console.error(`Could not email the ${edition.id} edition for ${session.id}`, error);
    return new Response("Email failed", { status: 500 });
  }

  console.log(`Emailed the ${edition.id} edition for checkout ${session.id}`);
  return Response.json({ received: true, delivered: true });
}

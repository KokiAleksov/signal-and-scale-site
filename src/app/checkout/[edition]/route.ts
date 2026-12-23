import { NextResponse, type NextRequest } from "next/server";

import { book } from "@/content/site";
import { canCheckout, findEdition } from "@/lib/checkout";
import { siteUrl } from "@/lib/site-url";
import { stripe } from "@/lib/stripe";

/**
 * GET /checkout/<edition> opens a Stripe Checkout page for that edition.
 * After paying, the buyer lands on /thank-you, and the Stripe webhook
 * (/api/stripe/webhook) emails them their download link.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/checkout/[edition]">) {
  const edition = findEdition((await params).edition);

  if (!edition || !canCheckout(edition.id)) {
    return NextResponse.redirect(new URL("/#buy", request.url), 303);
  }

  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: Math.round(edition.priceUsd * 100),
            product_data: {
              name: `${book.title}: ${edition.name}`,
              description: `${book.subtitle}. ${edition.format}, ${edition.pages} pages, PDF download.`,
              images: siteUrl.startsWith("https://") ? [`${siteUrl}${edition.cover.src}`] : undefined,
              // Stripe's tax code for e-books, used if Stripe Tax is turned on.
              tax_code: "txcd_10302000",
            },
          },
        },
      ],
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === "true" },
      allow_promotion_codes: true,
      metadata: { edition: edition.id },
      payment_intent_data: { metadata: { edition: edition.id } },
      success_url: `${siteUrl}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl}/#buy`,
    });

    if (!session.url) throw new Error("Stripe returned no checkout URL");
    return NextResponse.redirect(session.url, 303);
  } catch (error) {
    console.error(`Could not start the ${edition.id} checkout`, error);
    return NextResponse.redirect(new URL("/#buy", request.url), 303);
  }
}

import { createPolar } from "@polar-sh/sdk/2026-10";
import { NextResponse, type NextRequest } from "next/server";

import { editions } from "@/content/site";
import { canCheckout, polarEnvironment, polarProductId } from "@/lib/checkout";
import { siteUrl } from "@/lib/site-url";

/**
 * GET /checkout/<edition> starts a Polar checkout for that edition and sends
 * the buyer to it. After paying they land on /thank-you, and Polar emails them
 * the book.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/checkout/[edition]">,
) {
  const { edition: editionId } = await params;
  const edition = editions.find((item) => item.id === editionId);

  const accessToken = process.env.POLAR_ACCESS_TOKEN;

  if (!edition || !canCheckout(edition.id) || !accessToken) {
    // Unknown edition, or payments not set up yet: back to the editions.
    if (edition && !accessToken) console.error("POLAR_ACCESS_TOKEN is not set");
    return NextResponse.redirect(new URL("/#buy", request.url), 303);
  }

  const polar = createPolar({
    accessToken,
    environment: polarEnvironment(),
  });

  try {
    const checkout = await polar.checkouts.create({
      products: [polarProductId(edition.id)!],
      success_url: `${siteUrl}/thank-you?edition=${edition.id}&checkout_id={CHECKOUT_ID}`,
      return_url: `${siteUrl}/#buy`,
      metadata: { edition: edition.id },
    });
    return NextResponse.redirect(checkout.url, 303);
  } catch (error) {
    console.error(`Could not start the ${edition.id} checkout`, error);
    return NextResponse.redirect(new URL("/#buy", request.url), 303);
  }
}

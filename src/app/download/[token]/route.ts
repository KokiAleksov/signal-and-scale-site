import type { NextRequest } from "next/server";

import { contact } from "@/content/site";
import { bookFileName, bookFileUrl, findEdition } from "@/lib/checkout";
import { readDownloadToken } from "@/lib/download-token";

/**
 * GET /download/<token> serves a buyer's PDF. The token is signed and expires
 * (see download-token.ts). The file itself is fetched from a private address
 * that only the server knows, so the real location is never shared.
 */
export async function GET(_request: NextRequest, { params }: RouteContext<"/download/[token]">) {
  const grant = readDownloadToken((await params).token);
  const edition = findEdition(grant?.editionId);

  if (!grant || !edition) {
    return new Response(
      `This download link is invalid or has expired. Write to ${contact.email ?? "us"} for a new one.`,
      { status: 410, headers: { "content-type": "text/plain; charset=utf-8" } },
    );
  }

  const source = bookFileUrl(edition.id);
  if (!source) {
    console.error(`No book file is set for the ${edition.id} edition`);
    return new Response("The book file is not available right now. Please try again later.", {
      status: 503,
    });
  }

  const file = await fetch(source, { cache: "no-store" });
  if (!file.ok || !file.body) {
    console.error(`Fetching the ${edition.id} book file failed with ${file.status}`);
    return new Response("The book file is not available right now. Please try again later.", {
      status: 502,
    });
  }

  console.log(`Download of the ${edition.id} edition for checkout ${grant.sessionId}`);
  const headers = new Headers({
    "content-type": "application/pdf",
    "content-disposition": `attachment; filename="${bookFileName(edition)}"`,
    "cache-control": "private, no-store",
    "x-robots-tag": "noindex",
  });
  const length = file.headers.get("content-length");
  if (length) headers.set("content-length", length);

  return new Response(file.body, { headers });
}

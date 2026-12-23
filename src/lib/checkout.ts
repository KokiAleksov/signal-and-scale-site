import { editions, type Edition } from "@/content/site";

/**
 * Which editions are on sale, from CHECKOUT_EDITIONS: a comma-separated list
 * such as "quick-start,field,master". Read when the site is built, so the buy
 * buttons are part of the static page. Editions not listed show "Available soon".
 */
function editionsOnSale(): Set<string> {
  return new Set(
    (process.env.CHECKOUT_EDITIONS ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean),
  );
}

export function canCheckout(editionId: Edition["id"]): boolean {
  return editionsOnSale().has(editionId);
}

export function checkoutPath(editionId: Edition["id"]): string {
  return `/checkout/${editionId}`;
}

export function findEdition(id: string | null | undefined): Edition | undefined {
  return editions.find((edition) => edition.id === id);
}

/** Where each edition's PDF can be fetched by the server. Never shown to buyers. */
export function bookFileUrl(editionId: Edition["id"]): string | undefined {
  const name = `BOOK_FILE_URL_${editionId.replace(/-/g, "_").toUpperCase()}`;
  const value = process.env[name]?.trim();
  return value ? directDownloadUrl(value) : undefined;
}

/**
 * Dropbox share links open a preview page unless they end in dl=1, so a link
 * pasted straight from Dropbox's "Copy link" is turned into a direct download.
 */
export function directDownloadUrl(value: string): string {
  const url = new URL(value);
  if (url.hostname === "dropbox.com" || url.hostname.endsWith(".dropbox.com")) {
    url.searchParams.set("dl", "1");
  }
  return url.toString();
}

/** File name buyers see when they save the book, e.g. Signal-and-Scale-Field-Edition.pdf. */
export function bookFileName(edition: Edition): string {
  return `Signal-and-Scale-${edition.name.replace(/[^A-Za-z0-9]+/g, "-")}.pdf`;
}

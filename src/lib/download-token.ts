import { createHmac, timingSafeEqual } from "node:crypto";

import type { Edition } from "@/content/site";

/**
 * Download links are signed, so only buyers can fetch the book and a link
 * can't be edited to unlock another edition. A token holds the edition, the
 * Stripe Checkout Session it was paid with, and an expiry date.
 */
const DAY = 24 * 60 * 60;

function secret(): string {
  const value = process.env.DOWNLOAD_SECRET;
  if (!value || value.length < 32) {
    throw new Error("DOWNLOAD_SECRET must be set to a random string of 32+ characters");
  }
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function linkLifetimeDays(): number {
  const days = Number(process.env.DOWNLOAD_LINK_DAYS);
  return Number.isFinite(days) && days > 0 ? days : 30;
}

export function createDownloadToken(editionId: Edition["id"], sessionId: string): string {
  const expires = Math.floor(Date.now() / 1000) + linkLifetimeDays() * DAY;
  const payload = Buffer.from(`${editionId}|${sessionId}|${expires}`).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export type DownloadGrant = { editionId: string; sessionId: string };

/** The grant inside a valid, unexpired token, or null. */
export function readDownloadToken(token: string): DownloadGrant | null {
  const [payload, signature, ...rest] = token.split(".");
  if (!payload || !signature || rest.length > 0) return null;

  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  const [editionId, sessionId, expires] = Buffer.from(payload, "base64url")
    .toString("utf8")
    .split("|");
  if (!editionId || !sessionId || !(Number(expires) > Date.now() / 1000)) return null;

  return { editionId, sessionId };
}

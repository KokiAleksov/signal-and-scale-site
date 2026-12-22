import nodemailer from "nodemailer";

import { book, contact, type Edition } from "@/content/site";
import { linkLifetimeDays } from "@/lib/download-token";

/**
 * Sends the buyer their download link from the shop's own mailbox
 * (info@signalandscale.shop) over SMTP. The SMTP details come from the mail
 * provider that hosts the address; see the README.
 */
function transport() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  if (!host || !user || !pass) {
    throw new Error("SMTP_HOST, SMTP_USER and SMTP_PASSWORD must be set to send books");
  }
  const port = Number(process.env.SMTP_PORT) || 465;
  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!,
  );
}

type BookEmail = {
  to: string;
  name: string | null;
  edition: Edition;
  downloadUrl: string;
};

export async function sendBookEmail({ to, name, edition, downloadUrl }: BookEmail) {
  const from = process.env.EMAIL_FROM || `${book.title} <${process.env.SMTP_USER}>`;
  const replyTo = contact.email ?? undefined;
  const firstName = name?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hi ${firstName},` : "Hi,";
  const title = `${book.title}: ${edition.name}`;
  const days = linkLifetimeDays();
  const help = replyTo
    ? `Questions, or trouble downloading? Just reply to this email or write to ${replyTo}.`
    : "Questions, or trouble downloading? Just reply to this email.";

  const text = [
    greeting,
    "",
    `Thank you for buying ${title}. Download your copy (PDF, ${edition.pages} pages) here:`,
    "",
    downloadUrl,
    "",
    `The link works for ${days} days, so save the file somewhere safe.`,
    "",
    help,
    "",
    book.author,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;background:#faf7f4;font-family:Helvetica,Arial,sans-serif;color:#231f20">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px">
    <div style="width:44px;height:44px;border-radius:50%;background:#d16b1e"></div>
    <h1 style="font-size:28px;line-height:1.15;margin:24px 0 16px">Your copy of ${escapeHtml(title)}</h1>
    <p style="font-size:16px;line-height:1.6;margin:0 0 16px">${escapeHtml(greeting)}</p>
    <p style="font-size:16px;line-height:1.6;margin:0 0 24px">Thank you for buying the ${escapeHtml(edition.name)} (PDF, ${edition.pages} pages). Your book is ready to download.</p>
    <p style="margin:0 0 24px"><a href="${escapeHtml(downloadUrl)}" style="display:inline-block;background:#b4540e;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:999px">Download your book</a></p>
    <p style="font-size:14px;line-height:1.6;color:#4a4546;margin:0 0 8px">The link works for ${days} days, so save the file somewhere safe.</p>
    <p style="font-size:14px;line-height:1.6;color:#4a4546;margin:0 0 24px">${escapeHtml(help)}</p>
    <p style="font-size:16px;line-height:1.6;margin:0">${escapeHtml(book.author)}</p>
  </div>
</body>
</html>`;

  await transport().sendMail({
    from,
    to,
    replyTo,
    subject: `Your copy of ${title}`,
    text,
    html,
  });
}

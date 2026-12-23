import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SiteFooter } from "@/components/SiteFooter";
import { contact, thankYou } from "@/content/site";
import { findEdition } from "@/lib/checkout";
import { createDownloadToken } from "@/lib/download-token";
import { stripe } from "@/lib/stripe";

import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Thank you for your order",
  robots: { index: false, follow: false },
};

/** Where Stripe sends buyers after paying (?session_id=cs_...). */
export default function ThankYou({ searchParams }: PageProps<"/thank-you">) {
  return (
    <>
      <main id="main" className={styles.main}>
        <div className={`wrap ${styles.inner}`}>
          <span className={styles.sun} aria-hidden="true" />
          <p className="eyebrow">{thankYou.eyebrow}</p>
          <h1 className={styles.title}>{thankYou.title}</h1>
          <p className={styles.body}>{thankYou.body}</p>
          <Suspense fallback={null}>
            <DownloadNow searchParams={searchParams} />
          </Suspense>
          {contact.email ? (
            <p className={styles.body}>
              {thankYou.help} <a href={`mailto:${contact.email}`}>{contact.email}</a>.
            </p>
          ) : null}
          <p>
            <Link className="btn btn-outline" href="/">
              Back to the book
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

/** A download button straight away, when the checkout in the URL is paid. */
async function DownloadNow({ searchParams }: Pick<PageProps<"/thank-you">, "searchParams">) {
  const sessionId = (await searchParams).session_id;
  const href = typeof sessionId === "string" ? await paidDownloadPath(sessionId) : null;
  if (!href) return null;

  return (
    <p>
      <a className="btn btn-primary" href={href}>
        {thankYou.download}
      </a>
    </p>
  );
}

async function paidDownloadPath(sessionId: string): Promise<string | null> {
  if (!sessionId.startsWith("cs_")) return null;
  try {
    const session = await stripe().checkout.sessions.retrieve(sessionId);
    const edition = findEdition(session.metadata?.edition);
    if (session.payment_status !== "paid" || !edition) return null;
    return `/download/${createDownloadToken(edition.id, session.id)}`;
  } catch (error) {
    console.error("Could not look up the checkout on the thank-you page", error);
    return null;
  }
}

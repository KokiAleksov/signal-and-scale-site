import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/SiteFooter";
import { contact, thankYou } from "@/content/site";

import styles from "./page.module.css";

export const ensureStatic = "navigation";

export const metadata: Metadata = {
  title: "Thank you for your order",
  robots: { index: false, follow: false },
  alternates: { canonical: "/thank-you" },
};

/** Where Polar sends buyers after a successful payment. */
export default function ThankYou() {
  return (
    <>
      <main id="main" className={styles.main}>
        <div className={`wrap ${styles.inner}`}>
          <span className={styles.sun} aria-hidden="true" />
          <p className="eyebrow">{thankYou.eyebrow}</p>
          <h1 className={styles.title}>{thankYou.title}</h1>
          <p className={styles.body}>{thankYou.body}</p>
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

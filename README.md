# Signal and Scale

The website for **Signal and Scale: The B2B SaaS Sales Playbook** by Boshko Kitanov.
One landing page: the book, who it's for, the ten chapters, the three editions with prices, the author, and contact.

## Change prices, links and text

Everything a visitor reads is in one file: [`src/content/site.ts`](src/content/site.ts).

- **Prices:** `priceUsd`, `priceEur` and `regularPriceUsd` (the crossed-out price) on each edition.
- **Edition descriptions:** `description` (what the edition gives the reader) and `bestFor` (shown after "Best for") on each edition.
- **Buy buttons:** turned on by `CHECKOUT_EDITIONS` and the Stripe settings below. Editions not on sale read "Available soon".
- **Thank-you page:** the text buyers see after paying is `thankYou` in the same file.
- **Contact:** set `contact.email` and `contact.linkedinUrl`. While both are `null` the section says contact details are coming soon.
- **Covers:** replace the images in `src/assets/` and keep the same file names.

## Selling the book (Stripe)

Payments go through Stripe, on the US LLC's account. Buyers get their book by email from info@signalandscale.shop.

How a sale works:

1. The buyer clicks **Buy** on an edition. `/checkout/<edition>` creates a Stripe Checkout page with that edition's price from `src/content/site.ts` and sends the buyer there.
2. The buyer pays. Stripe sends them back to `/thank-you`, which shows a **Download your book** button straight away.
3. Stripe calls the webhook `/api/stripe/webhook`. It emails the buyer a download link from info@signalandscale.shop. If sending fails, Stripe retries for up to three days.
4. Download links (`/download/<token>`) are signed and expire after 30 days, so they can't be guessed or edited to unlock another edition. The server fetches the PDF from a private address that buyers never see.

One-time setup:

1. **Book files.** Put each edition's PDF somewhere private that gives a direct-download link, for example a private S3 or Cloudflare R2 file, or a Dropbox share link (paste it as Dropbox gives it; the site switches it to a direct download). Never put them in this repository: it is public.
2. **Stripe keys.** In the Stripe Dashboard, under *Developers > API keys*, copy the secret key (`sk_live_...`, or `sk_test_...` for test mode).
3. **Webhook.** Under *Developers > Webhooks*, add an endpoint at `https://<your domain>/api/stripe/webhook` that sends `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Copy its signing secret (`whsec_...`).
4. **Email (Gmail).** info@signalandscale.shop is on Gmail, so the site sends through Gmail's SMTP server. Turn on 2-Step Verification for the account, then create an app password at https://myaccount.google.com/apppasswords. Set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=info@signalandscale.shop` and `SMTP_PASSWORD` to the 16-character app password. If info@ is a "Send mail as" alias on a personal Gmail account instead, use that Gmail address as `SMTP_USER` and keep `EMAIL_FROM=Signal and Scale <info@signalandscale.shop>`. Gmail allows about 500 emails a day on a personal account and 2,000 on Google Workspace.
5. **Download secret.** Generate a random string of 32 or more characters, for example with `openssl rand -base64 32`.
6. Set the environment variables below in your host (Netlify: *Site configuration > Environment variables*), then redeploy.
7. Recommended in the Stripe Dashboard: turn on *Settings > Emails > Successful payments* so buyers also get Stripe's receipt, and look at Stripe Tax for sales taxes such as EU VAT on e-books (then set `STRIPE_AUTOMATIC_TAX=true`).

To try it without real money, use the test-mode keys and pay with the card `4242 4242 4242 4242`, any future date and any CVC.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.9 or newer (22 is what the project is tested with).

**On Windows:** double-click `start-site.bat`. It installs the packages the first time, starts the site and opens your browser. Close its window to stop the site.

**Or from a terminal:**

```bash
npm install
npm run dev
```

Open http://localhost:3000. The page reloads as you edit.

Before publishing, run all checks (lint, types and a production build):

```bash
npm run check
```

## Put it online

The page is prerendered at build time, so it loads as fast as a plain HTML file while still being a full Node.js app.

**Cloudflare Workers (where the site is hosted):** the repository is set up for Cloudflare with the OpenNext adapter (`wrangler.jsonc`, `open-next.config.ts`). The free Workers plan allows selling, and the site fits its 3 MB size limit.

1. In the Cloudflare dashboard, open *Workers & Pages → Create → Import a repository* and pick this GitHub repository (production branch `main`).
2. Build command: `npx opennextjs-cloudflare build`. Deploy command: `npx opennextjs-cloudflare deploy`.
3. Under the build's *Variables*, add `SITE_URL` (for example `https://signalandscale.shop`) and `CHECKOUT_EDITIONS=quick-start,field,master`. These are read during the build.
4. After the first deploy, open the Worker's *Settings → Variables and Secrets* and add the secrets from the table below as type *Secret*: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `DOWNLOAD_SECRET`, `BOOK_FILE_URL_*`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM`. Add `SITE_URL` here too.
5. Under *Settings → Domains & Routes*, add the custom domain `signalandscale.shop`.

To try the Cloudflare build on your computer: put the variables in a `.dev.vars` file (same format as `.env.example`, never committed) and run `npm run preview`.

**Netlify (also works, free plan allows selling):**
1. Push this folder to a GitHub repository.
2. In Netlify, choose *Add new site → Import an existing project* and pick the repository. Netlify detects Next.js and needs no settings.
3. Under *Site configuration → Environment variables*, add `SITE_URL` with your final address, for example `https://www.example.com`.
4. Add your domain under *Domain management*.

**Vercel:** import the repository the same way. Note that Vercel's free Hobby plan is for non-commercial use, so a site that sells needs the Pro plan.

**Any Node.js server (Render, Railway, a VPS):**

```bash
npm ci
SITE_URL=https://www.example.com npm run build
npm start          # serves on port 3000, or set PORT
```

**Docker:**

```bash
docker build --build-arg SITE_URL=https://www.example.com \
  --build-arg CHECKOUT_EDITIONS=quick-start,field,master -t signal-and-scale .
docker run -p 3000:3000 --env-file .env.production signal-and-scale   # the secrets from the table below
```

### Environment variables

| Name       | Required | What it does                                                                                     |
| ---------- | -------- | ------------------------------------------------------------------------------------------------ |
| `SITE_URL` | Yes, once you have a domain | Your public address, read when the site is built. Used for the canonical link, sitemap, social previews and the page buyers return to after paying and the download links in emails. On Netlify and Vercel the platform address is used until you set it. |
| `CHECKOUT_EDITIONS` | To sell | Editions on sale, comma-separated: `quick-start,field,master`. Read when the site is built; editions not listed show "Available soon". |
| `STRIPE_SECRET_KEY` | To sell | **Secret.** Stripe secret key. |
| `STRIPE_WEBHOOK_SECRET` | To sell | **Secret.** Signing secret of the webhook endpoint. |
| `STRIPE_AUTOMATIC_TAX` | No | `true` to let Stripe Tax add sales tax or VAT (turn on Stripe Tax first). |
| `DOWNLOAD_SECRET` | To sell | **Secret.** Random string of 32+ characters that signs download links. Changing it breaks links already sent. |
| `DOWNLOAD_LINK_DAYS` | No | How long download links work. Default 30. |
| `BOOK_FILE_URL_QUICK_START`, `BOOK_FILE_URL_FIELD`, `BOOK_FILE_URL_MASTER` | To sell | **Secret.** Private direct-download address of each edition's PDF. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | To sell | **Secret password.** SMTP login for info@signalandscale.shop. Port defaults to 465 (SSL); 587 uses STARTTLS. |
| `EMAIL_FROM` | No | Sender shown to buyers. Default `Signal and Scale <SMTP_USER>`. |

Secrets go only in your host's settings, never in a file in the repository. See `.env.example` for a template. For local testing, copy it to `.env.local`.

## How it's built

- **Next.js 16.5** with the App Router and Turbopack, hosted on Cloudflare Workers through the OpenNext adapter. The home page exports `dynamic = "error"`, so the build fails if anything would stop it being served as static HTML. (Cache Components are off until OpenNext fully supports them.)
- **React 19.3 Server Components only.** The page ships no components of its own to the browser.
- **TypeScript** in strict mode. All content is typed in `src/content/site.ts`.
- **CSS Modules** with design tokens in `src/app/globals.css`. Uses CSS subgrid (so prices line up across the edition cards), 3D transforms for the books (their thickness follows the page count), and a scroll-driven animation for the header rule.
- **next/font** self-hosts Archivo and Caveat from Google Fonts, so there are no third-party requests and no layout shift.
- **next/image** serves the covers as AVIF or WebP at the right size for each screen.
- **SEO:** page metadata, Open Graph and Twitter cards with a preview image, `sitemap.xml`, `robots.txt`, icons, and schema.org `Book` data with each edition's price.

```
src/
  app/          layout, page, global styles, icons, social image, sitemap, robots
  assets/       cover images and the hand-drawn illustration
  components/   one component (and CSS module) per section
  content/      site.ts: every word, price and link
  lib/          price formatting, site URL, Stripe client, download links and the book email
```

## Notes

- `npm install` reports a "high severity" advisory in `braces`. It comes from the ESLint plugin used only for linting during development and never reaches the website. There is no fix yet that keeps the current Next.js lint rules.
- The crossed-out "regular" prices: if you sell to buyers in the EU, price-reduction rules may require the crossed-out price to be one you actually charged in the 30 days before the discount. Check this before launch.

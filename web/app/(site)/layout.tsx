import type { Metadata, Viewport } from 'next';
import Script from 'next/script';

/* The landing page's root layout (taste-skill 2.5.1 starter, translated). Its <html> carries the page type and
   the dealt looks; the kit is loaded from public/assets as plain files, the page CSS from public/landing.css. */

const TITLE = 'Rollcall: staff attendance and payroll software for colleges in India';
const DESCRIPTION =
  'Face and RFID punches, leave approvals and payslips with PF, ESI, professional tax and TDS, for teaching, non-teaching and support staff. Self-hosted on one Node server.';

/* the share image needs the site's own address: set NEXT_PUBLIC_SITE_URL at build time (no domain is known yet) */
const SITE = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(SITE ? { metadataBase: new URL(SITE) } : {}),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { type: 'website', title: TITLE, description: 'Attendance, leave and payroll for college staff, self-hosted.', ...(SITE ? { images: ['/share.jpg'] } : {}) },
  twitter: { card: SITE ? 'summary_large_image' : 'summary' },
  icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }] },
  other: { 'site-kind': 'software', 'page-type': 'software' },
  // canonical: until the client's domain is known it stays out (taste-skill system.md, Head)
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#f8f8f8' };

const enterLine = "document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)";
const momentsLine = "document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)";

const KIT_CSS = [
  '/assets/system.css',
  '/assets/ui/cards.css',
  '/assets/motion/motion.css',
  '/assets/backgrounds/backgrounds.css',
  '/assets/layout/layout.css',
  '/assets/icons/icon.css',
  '/assets/ui/base.css',
  '/assets/ui/notify/fragment.css',
  '/assets/ui/toggles/fragment.css',
  '/assets/ui/window/fragment.css',
  '/assets/ui/cursor/fragment.css',
  '/assets/ui/doc/fragment.css',
  '/assets/ui/stat/fragment.css',
  '/assets/ui/checklist/fragment.css',
  '/assets/diagrams/diagram.css',
];

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-type="software" data-radius="soft" data-ground="sage" data-buttons="arrow" data-motion="" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wdth,wght@75..100,400..700&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />
        {KIT_CSS.map(href => <link key={href} rel="stylesheet" href={href} />)}
        {/* the :root block exactly as start.mjs printed it, then the page CSS (inside visuals only) */}
        <link rel="stylesheet" href="/landing.css" />
        <script dangerouslySetInnerHTML={{ __html: enterLine }} />
        <script src="/assets/backgrounds/backgrounds.js" />
        <script dangerouslySetInnerHTML={{ __html: momentsLine }} />
        <link rel="modulepreload" href="/assets/moments/moments.js" />
        <link rel="modulepreload" href="/assets/moments/lib.js" />
        <link rel="modulepreload" href="/assets/moments/iris-opens/moment.js" />
        <link rel="modulepreload" href="/assets/moments/counter-rolls/moment.js" />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Script type="module" src="/assets/system.js" strategy="afterInteractive" />
        <Script type="module" src="/assets/motion/motion.js" strategy="afterInteractive" />
        <Script type="module" src="/assets/layout/layout.js" strategy="afterInteractive" />
        <Script type="module" src="/assets/diagrams/mount.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}

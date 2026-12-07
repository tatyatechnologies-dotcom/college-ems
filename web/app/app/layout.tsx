import type { Metadata, Viewport } from 'next';
import '@/styles/app.css';
import { AppRoot } from '@/components/AppRoot';

/* The root layout of /app (the working product). The landing page at / has its own root layout in
   app/(site), so the app's global stylesheet and theme script never reach it. */
export const metadata: Metadata = {
  title: 'Rollcall',
  description: 'Staff attendance, leave and payroll for colleges.',
};
export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover',
  themeColor: [{ media: '(prefers-color-scheme: light)', color: '#f5f5f7' }, { media: '(prefers-color-scheme: dark)', color: '#000000' }],
};

// Apply the saved light/dark choice before first paint, so there is no flash.
const themeScript = `try{var t=localStorage.getItem('rollcall-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

/* Everything under /app shares one client-side root: the store, the shell and the sheet survive navigation. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body><AppRoot>{children}</AppRoot></body>
    </html>
  );
}

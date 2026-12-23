import { InitialLoading } from '@/components/initial-loading';
import { GroceryAssistant } from '@/components/grocery-assistant';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AuthPromptProvider } from '@/components/auth-prompt';
import { Footer } from '@/components/footer';
import { Navbar } from '@/components/navbar';
import { themeScript } from '@/components/theme-script';
import './globals.css';
import '@/components/dashboard/workspace.css';
import '@/components/loading.css';
import { ToastHost } from '@/components/toast';

export const metadata: Metadata = {
  title: 'nitya | Everyday needs, simplified.',
  icons: { icon: '/brand/icon.svg' },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
  const key = 'nitya-brand-reload';
  let forced = false;
  let first = false;
  try {
    const stamp = Number(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    const age = Date.now() - stamp;
    forced = stamp > 0 && age >= 0 && age < 15000 && performance.getEntriesByType('navigation')[0]?.type === 'reload';
  } catch {}
  try {
    first = localStorage.getItem('nitya-visited') !== '1';
    localStorage.setItem('nitya-visited', '1');
  } catch {}
  if (first || forced) document.documentElement.dataset.nityaStartup = 'show';
  window.addEventListener('keydown', (event) => {
    if (!event.ctrlKey || event.altKey || event.metaKey || event.code !== 'KeyR') return;
    try {
      if (event.shiftKey) sessionStorage.setItem(key, String(Date.now()));
      else sessionStorage.removeItem(key);
    } catch {}
  }, { capture: true });
})();`,
          }}
        />
      </head>
      <body className="site-shell">
        <InitialLoading />
        <noscript>
          <style>{'.nitya-brand-loading { display: none !important; }'}</style>
        </noscript>
        <AuthPromptProvider>
          <ToastHost />
          <Navbar />
          <div className="site-content">{children}</div>
          <Footer />
          <GroceryAssistant />
        </AuthPromptProvider>
      </body>
    </html>
  );
}

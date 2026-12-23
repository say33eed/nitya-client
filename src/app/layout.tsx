import { InitialLoading } from '@/components/initial-loading';
import { GroceryAssistant } from '@/components/grocery-assistant';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AuthPromptProvider } from '@/components/auth-prompt';
import { Footer } from '@/components/footer';
import { Navbar } from '@/components/navbar';
import { themeScript } from '@/components/theme-script';
import './globals.css';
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

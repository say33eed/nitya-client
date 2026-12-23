'use client';

import { ErrorPage } from '@/components/error-page';
import { themeScript } from '@/components/theme-script';
import './globals.css';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ErrorPage kind="error" retry={reset} />
      </body>
    </html>
  );
}

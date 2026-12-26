'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { Button } from './button';

export function RouteRetry() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button loading={pending} onClick={() => startTransition(() => router.refresh())}>
      <RefreshCw size={17} aria-hidden="true" />
      Try again
    </Button>
  );
}

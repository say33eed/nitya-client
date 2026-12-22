import { Suspense } from 'react';
import { Market } from '@/components/shop/market';
export default function Page() {
  return (
    <Suspense fallback={<main className="foundation-preview">Loading market…</main>}>
      <Market />
    </Suspense>
  );
}

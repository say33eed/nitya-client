import { MarketSkeleton } from '@/components/loading';
import { Suspense } from 'react';
import { Market } from '@/components/shop/market';
export default function Page() {
  return (
    <Suspense fallback={<MarketSkeleton />}>
      <Market />
    </Suspense>
  );
}

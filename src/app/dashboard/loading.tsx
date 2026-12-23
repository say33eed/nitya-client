'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { WorkspaceSkeleton } from '@/components/loading';
function DestinationLoading() {
  const view = useSearchParams().get('view');
  return <WorkspaceSkeleton view={view ?? 'overview'} />;
}
export default function Loading() {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <DestinationLoading />
    </Suspense>
  );
}

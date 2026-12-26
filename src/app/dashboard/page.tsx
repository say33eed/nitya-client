import { DashboardEntry } from '@/components/dashboard-entry';
import { dashboardView } from '@/lib/dashboard-view';
import { notFound } from 'next/navigation';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const view = dashboardView((await searchParams).view);
  if (view === null) notFound();
  return <DashboardEntry view={view} />;
}

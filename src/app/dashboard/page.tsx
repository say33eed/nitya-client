import { DashboardEntry } from '@/components/dashboard-entry';
export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const { view } = await searchParams;
  return (
    <DashboardEntry
      view={
        view === 'my-orders' ||
        view === 'checkout' ||
        view === 'cart' ||
        view === 'profile' ||
        view === 'managers' ||
        view === 'transactions' ||
        view === 'add-products' ||
        view === 'my-store' ||
        view === 'manage-orders'
          ? view
          : 'overview'
      }
    />
  );
}

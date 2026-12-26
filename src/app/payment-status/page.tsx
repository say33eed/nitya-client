import { ErrorPage } from '@/components/error-page';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ receipt?: string }>;
}) {
  const { receipt } = await searchParams;
  const valid = typeof receipt === 'string' && /^[a-f0-9-]{36}$/.test(receipt);
  return (
    <ErrorPage
      kind="unavailable"
      title="Payment confirmation unavailable."
      description="We could not confirm your payment return. Check your order status before trying to pay again."
      backHref={
        valid
          ? `/dashboard?view=checkout&receipt=${encodeURIComponent(receipt)}`
          : '/dashboard?view=my-orders'
      }
      backLabel={valid ? 'Check payment status' : 'View my orders'}
    />
  );
}

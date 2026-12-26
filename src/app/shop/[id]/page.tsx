import { fetchWithAccess } from '@/lib/api-access';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { apiOrigin } from '@/config/env.mjs';
import type { Product } from '@/lib/catalogue';
import { failureKind } from '@/lib/failure';
import { ProductStudio } from '@/components/shop/product-studio';
import { ErrorPage } from '@/components/error-page';

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const next = `/shop/${encodeURIComponent(id)}`;
  let response: Response;
  try {
    const origin = apiOrigin(process.env.API_ORIGIN);
    ({ response } = await fetchWithAccess(
      new URL(`/api/products/${encodeURIComponent(id)}`, origin),
      new Headers({ cookie: (await cookies()).toString() }),
    ));
  } catch {
    return (
      <ErrorPage
        kind="unavailable"
        title="Unable to load product."
        retryCurrent
        backHref="/shop"
        backLabel="Back to shop"
      />
    );
  }
  if (response.status === 404) notFound();
  if (!response.ok) {
    const kind = failureKind(response.status);
    return (
      <ErrorPage
        kind={kind}
        signInNext={next}
        retryCurrent={kind === 'unavailable' || kind === 'error' || kind === 'rate-limit'}
        backHref="/shop"
        backLabel="Back to shop"
      />
    );
  }
  const body = (await response.json().catch(() => null)) as { data?: Product } | null;
  if (!body?.data || typeof body.data._id !== 'string')
    return (
      <ErrorPage
        kind="unavailable"
        title="Unable to load product."
        retryCurrent
        backHref="/shop"
        backLabel="Back to shop"
      />
    );
  return <ProductStudio product={body.data} />;
}

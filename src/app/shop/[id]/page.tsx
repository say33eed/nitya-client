import { apiAccess } from '@/lib/api-access';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { apiOrigin } from '@/config/env.mjs';
import type { Product } from '@/lib/catalogue';
import { ProductStudio } from '@/components/shop/product-studio';
export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const origin = apiOrigin(process.env.API_ORIGIN);
  let response: Response;
  try {
    const access = await apiAccess(origin, new Headers({ cookie: (await cookies()).toString() }));
    response = await fetch(`${origin}/api/products/${encodeURIComponent(id)}`, {
      headers: access.headers,
      cache: 'no-store',
    });
  } catch {
    return (
      <main className="dashboard-page">
        <h1>Unable to load product</h1>
        <Link href="/shop">Back to market</Link>
      </main>
    );
  }
  if (response.status === 401)
    redirect('/shop?authNext=' + encodeURIComponent(`/shop/${encodeURIComponent(id)}`));
  if (response.status === 404) notFound();
  if (!response.ok)
    return (
      <main className="dashboard-page">
        <h1>Product unavailable</h1>
        <Link href="/shop">Back to market</Link>
      </main>
    );
  const { data } = (await response.json()) as { data: Product };
  return <ProductStudio product={data} />;
}

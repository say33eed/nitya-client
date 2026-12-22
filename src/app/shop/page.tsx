import { FeaturedProducts } from '@/components/home/featured-products';
import Link from 'next/link';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const { category } = await searchParams;
  if (typeof category === 'string' && category)
    return (
      <main>
        <FeaturedProducts key={category} category={category} />
      </main>
    );
  return (
    <main className="foundation-preview">
      <h1>Shop</h1>
      <p className="muted-text mt-4">Our grocery catalogue is coming soon.</p>
      <Link href="/" className="button button-primary mt-6">
        Back to home
      </Link>
    </main>
  );
}

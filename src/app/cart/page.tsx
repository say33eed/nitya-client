import Link from 'next/link';

export default function Page() {
  return (
    <main className="foundation-preview">
      <h1>My cart</h1>
      <p className="muted-text mt-4">Your cart is empty.</p>
      <Link href="/shop" className="button button-primary mt-6">
        Browse shop
      </Link>
    </main>
  );
}

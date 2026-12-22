import Link from 'next/link';

export default function Page() {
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

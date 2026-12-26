import { ErrorPage } from '@/components/error-page';

export default function NotFound() {
  return (
    <ErrorPage
      kind="not-found"
      title="Product not found."
      description="This product may have been removed or is no longer available."
      backHref="/shop"
      backLabel="Back to shop"
    />
  );
}

export type Product = {
  _id: string;
  name: string;
  description?: string;
  storeName: string;
  category: string;
  unit: string;
  price: number;
  discount: number;
  stock: number;
  image: string;
};
export type CartItem = { _id: string; quantity: number; product: Product };
export const money = (price: number) => `৳${price.toFixed(2).replace(/\.00$/, '')}`;
export const salePrice = (product: Product) =>
  Math.round(product.price * (100 - product.discount)) / 100;
export async function requestData<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...options, credentials: 'same-origin', cache: 'no-store' });
  const body = await response.json().catch(() => null);
  if (!body) {
    throw new Error(
      response.status === 401
        ? 'Sign in first.'
        : response.status === 403
          ? 'Access not granted.'
          : 'Service temporarily unavailable. Check your cart before retrying a cart update.',
    );
  }
  if (!response.ok) throw new Error(body.error?.message || 'Request failed. Try again.');
  return body.data as T;
}

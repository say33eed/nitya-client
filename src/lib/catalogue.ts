import { failureKind, readFailureMessages } from './failure.ts';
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
const discountFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
  roundingMode: 'trunc',
});
export const formatDiscount = (discount: number) => discountFormatter.format(discount);
export const salePrice = (product: Product) =>
  Math.round(product.price * (100 - product.discount)) / 100;
function failureMessage(status: number, cartMutation: boolean): string {
  switch (status) {
    case 400:
      return 'Check the submitted information and try again.';
    case 401:
      return 'Please sign in to continue.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource is no longer available.';
    case 429:
      return 'Too many requests. Please wait a moment and try again.';
    default:
      return status >= 500 || status === 0
        ? cartMutation
          ? 'Unable to confirm the cart update. Check your cart before trying again.'
          : 'Service temporarily unavailable. Please try again.'
        : 'Request failed. Please try again.';
  }
}

export async function requestData<T>(path: string, options?: RequestInit): Promise<T> {
  const read = ['GET', 'HEAD'].includes((options?.method ?? 'GET').toUpperCase());
  const cartMutation =
    /^\/api\/cart(?:\/|$|\?)/.test(path) &&
    !['GET', 'HEAD'].includes((options?.method ?? 'GET').toUpperCase());
  let response: Response;
  try {
    response = await fetch(path, { ...options, credentials: 'same-origin', cache: 'no-store' });
  } catch (error) {
    if (options?.signal?.aborted) throw error;
    throw new Error(
      read
        ? readFailureMessages.unavailable
        : cartMutation
          ? failureMessage(0, true)
          : 'Unable to connect. Check your connection and try again.',
    );
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body || !('data' in Object(body))) {
    const message = body?.error?.message;
    throw new Error(
      read || [401, 403, 429].includes(response.status)
        ? readFailureMessages[failureKind(response.ok ? 502 : response.status)]
        : response.status < 500 && typeof message === 'string' && message.trim()
          ? message
          : failureMessage(response.status, cartMutation),
    );
  }
  return body.data as T;
}

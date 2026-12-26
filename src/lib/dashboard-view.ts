const views = [
  'overview',
  'my-orders',
  'checkout',
  'cart',
  'profile',
  'managers',
  'transactions',
  'add-products',
  'my-store',
  'manage-orders',
  'categories',
] as const;

export function dashboardView(value: unknown): string | null {
  if (value === undefined || value === null) return 'overview';
  return typeof value === 'string' && views.some((view) => view === value) ? value : null;
}

export type StatusCount = { status: string; count: number };
const statuses = [
  'pending',
  'confirmed',
  'processing',
  'ready_for_delivery',
  'out_for_delivery',
  'delivered',
  'cancelled',
];
export function statusLabel(status: string) {
  return status.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
export function orderDistribution(counts: StatusCount[]) {
  const colors = ['#eab308', '#0ea5e9', '#6366f1', '#a855f7', '#14b8a6', '#65a30d', '#ef4444'];
  return [
    ...statuses,
    ...counts.map((row) => row.status).filter((status) => !statuses.includes(status)),
  ].map((status, i) => ({
    label: statusLabel(status),
    value: counts.find((row) => row.status === status)?.count ?? 0,
    color: colors[i] ?? '#888888',
  }));
}

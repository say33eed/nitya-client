import type { NextRequest } from 'next/server';
import { proxy } from '@/lib/api-proxy';
export const dynamic = 'force-dynamic';
export function GET(request: NextRequest) {
  return proxy(request, ['cart']);
}
export function POST(request: NextRequest) {
  return proxy(request, ['cart']);
}

export function PATCH(request: NextRequest) {
  return proxy(request, ['cart']);
}
export function DELETE(request: NextRequest) {
  return proxy(request, ['cart']);
}

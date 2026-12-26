import { NextRequest, NextResponse } from 'next/server';
import { proxy } from '@/lib/api-proxy';

const customerReturn = (kind: string) => ['success', 'fail', 'cancel'].includes(kind);

function recovery(request: NextRequest) {
  const url = new URL('/payment-status', request.url);
  const id = request.nextUrl.searchParams.get('id');
  if (id && /^[a-f0-9-]{36}$/.test(id)) url.searchParams.set('receipt', id);
  // Never forward the gateway token, callback payload, or claim that a payment failed.
  return NextResponse.redirect(url, { status: 303, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest, context: { params: Promise<{ kind: string }> }) {
  const { kind } = await context.params;
  const response = await proxy(request, ['payments', kind]);
  // Keep the gateway IPN's HTTP status and the successful callback redirect intact.
  if (customerReturn(kind) && response.status >= 400) return recovery(request);
  return response;
}

export async function GET(request: NextRequest, context: { params: Promise<{ kind: string }> }) {
  if (customerReturn((await context.params).kind)) return recovery(request);
  return NextResponse.json(
    { error: { message: 'Method not allowed.' } },
    { status: 405, headers: { Allow: 'POST' } },
  );
}

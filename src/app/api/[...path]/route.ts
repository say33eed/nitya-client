import { NextResponse } from 'next/server';

function missing() {
  return NextResponse.json(
    { error: { code: 'NOT_FOUND', message: 'Route not found.' } },
    {
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    },
  );
}

export {
  missing as GET,
  missing as POST,
  missing as PUT,
  missing as PATCH,
  missing as DELETE,
  missing as OPTIONS,
};

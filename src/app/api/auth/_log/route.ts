import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  return NextResponse.json({ success: true });
}

export async function POST(request: Request) {
  return NextResponse.json({ success: true });
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Allow': 'GET, POST, OPTIONS',
      'Content-Type': 'application/json'
    },
  });
}

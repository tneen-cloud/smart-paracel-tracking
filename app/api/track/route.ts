import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tracking, type } = body;

    const response = await fetch('https://api.tajmex.com/all/parcels/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tracking, type }),
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('API Proxy Error:', error);
    return NextResponse.json({ status: 'error', message: 'Failed to fetch tracking data' }, { status: 500 });
  }
}

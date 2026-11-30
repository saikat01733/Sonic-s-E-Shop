import { NextRequest, NextResponse } from 'next/server';
import { getMongoDb } from '@/lib/db';
import { VisitorLogItem } from '@/lib/types';

function detectDeviceAndBrowser(ua: string): { device: VisitorLogItem['device']; browser: string } {
  const lower = ua.toLowerCase();
  const device: VisitorLogItem['device'] = /ipad|tablet|playbook|silk/i.test(lower)
    ? 'Tablet'
    : /mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(lower)
    ? 'Mobile'
    : 'Desktop';

  let browser = 'Other';
  if (lower.includes('edg/')) browser = 'Edge';
  else if (lower.includes('chrome/') && !lower.includes('edg/')) browser = 'Chrome';
  else if (lower.includes('safari/') && !lower.includes('chrome/')) browser = 'Safari';
  else if (lower.includes('firefox/')) browser = 'Firefox';

  return { device, browser };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawPath = typeof body?.path === 'string' ? body.path.slice(0, 200) : '/';
    if (rawPath.startsWith('/admin') || rawPath.startsWith('/api')) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const ua = req.headers.get('user-agent') || '';
    if (/bot|crawler|spider|headless|uptime/i.test(ua)) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const db = await getMongoDb();
    if (!db) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    const forwardedFor = req.headers.get('x-forwarded-for');
    const ip =
      (forwardedFor ? forwardedFor.split(',')[0].trim() : '') ||
      req.headers.get('x-real-ip')?.trim() ||
      '127.0.0.1';

    const country = req.headers.get('x-vercel-ip-country') || undefined;
    const rawCity = req.headers.get('x-vercel-ip-city');
    let city: string | undefined;
    if (rawCity) {
      try {
        city = decodeURIComponent(rawCity);
      } catch {
        city = rawCity;
      }
    }

    const now = Date.now();
    // Deduplicate same IP + path within 5 minutes to avoid refresh noise
    const recent = await db.collection('visitors').findOne({
      ip,
      path: rawPath,
      timestamp: { $gte: now - 5 * 60 * 1000 },
    });

    if (recent) {
      return NextResponse.json({ ok: true, deduplicated: true });
    }

    const { device, browser } = detectDeviceAndBrowser(ua);
    const referrer = typeof body?.referrer === 'string' && body.referrer.trim()
      ? body.referrer.slice(0, 250)
      : undefined;

    const entry: VisitorLogItem = {
      id: `vis-${now}-${Math.floor(Math.random() * 1000)}`,
      ip,
      country,
      city,
      path: rawPath,
      referrer,
      device,
      browser,
      timestamp: now,
      dateStr: new Date(now).toLocaleString('en-US', {
        timeZone: 'Asia/Dhaka',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    await db.collection('visitors').insertOne(entry as any);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}

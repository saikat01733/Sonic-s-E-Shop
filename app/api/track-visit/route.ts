import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { getMongoDb } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { VisitorLogItem } from '@/lib/types';

function detectDeviceDetails(ua: string): {
  device: VisitorLogItem['device'];
  os: string;
  browser: string;
} {
  const lower = ua.toLowerCase();

  const device: VisitorLogItem['device'] = /ipad|tablet|playbook|silk/i.test(lower)
    ? 'Tablet'
    : /mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(lower)
    ? 'Mobile'
    : 'Desktop';

  let os = 'Other';
  if (lower.includes('iphone') || lower.includes('ipad') || lower.includes('ipod')) os = 'iOS';
  else if (lower.includes('android')) os = 'Android';
  else if (lower.includes('windows')) os = 'Windows';
  else if (lower.includes('mac os') || lower.includes('macintosh')) os = 'macOS';
  else if (lower.includes('linux')) os = 'Linux';

  let browser = 'Other';
  if (lower.includes('samsungbrowser')) browser = 'Samsung Internet';
  else if (lower.includes('edg/')) browser = 'Edge';
  else if (lower.includes('opr/') || lower.includes('opera')) browser = 'Opera';
  else if (lower.includes('chrome/') && !lower.includes('edg/')) browser = 'Chrome';
  else if (lower.includes('safari/') && !lower.includes('chrome/')) browser = 'Safari';
  else if (lower.includes('firefox/')) browser = 'Firefox';

  return { device, os, browser };
}

function decodeHeader(val: string | null): string | undefined {
  if (!val) return undefined;
  try {
    return decodeURIComponent(val).trim() || undefined;
  } catch {
    return val.trim() || undefined;
  }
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

    // Hash IP in-memory strictly for anonymized deduplication & active-visitor counting; never store raw IP
    const forwardedFor = req.headers.get('x-forwarded-for');
    const rawIp =
      (forwardedFor ? forwardedFor.split(',')[0].trim() : '') ||
      req.headers.get('x-real-ip')?.trim() ||
      'unknown';
    const visitorKey = createHash('sha256').update(`${rawIp}::sonic-privacy-salt`).digest('hex').slice(0, 16);

    const country = decodeHeader(req.headers.get('x-vercel-ip-country'));
    const region = decodeHeader(req.headers.get('x-vercel-ip-country-region'));
    const city = decodeHeader(req.headers.get('x-vercel-ip-city'));

    const currentUser = await getCurrentUser(req).catch(() => null);
    const userIdentity = currentUser
      ? {
          userId: currentUser.id,
          userName: currentUser.name || currentUser.email || 'Member',
          ...(currentUser.email ? { userEmail: currentUser.email } : {}),
        }
      : {};

    const now = Date.now();
    // Deduplicate same visitor + path within 5 minutes
    const recent = await db.collection('visitors').findOne({
      visitorKey,
      path: rawPath,
      timestamp: { $gte: now - 5 * 60 * 1000 },
    });

    if (recent) {
      // Refresh live heartbeat timestamp without creating duplicate page view rows
      const updatedDateStr = new Date(now).toLocaleString('en-US', {
        timeZone: 'Asia/Dhaka',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      await db.collection('visitors').updateOne(
        { id: recent.id },
        { $set: { timestamp: now, dateStr: updatedDateStr, ...userIdentity } }
      );
      return NextResponse.json({ ok: true, deduplicated: true, heartbeat: true });
    }

    const { device, os, browser } = detectDeviceDetails(ua);

    let referrer: string | undefined;
    if (typeof body?.referrer === 'string' && body.referrer.trim()) {
      try {
        referrer = new URL(body.referrer).hostname.replace(/^www\./, '');
      } catch {
        referrer = body.referrer.slice(0, 100);
      }
    }

    const entry: VisitorLogItem = {
      id: `vis-${now}-${Math.floor(Math.random() * 1000)}`,
      visitorKey,
      ...userIdentity,
      ...(country ? { country } : {}),
      ...(region ? { region } : {}),
      ...(city ? { city } : {}),
      path: rawPath,
      ...(referrer ? { referrer } : {}),
      device,
      os,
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

'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return;

    const sendPing = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      fetch('/api/track-visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: pathname,
          referrer: typeof document !== 'undefined' ? document.referrer : '',
        }),
        keepalive: true,
      }).catch(() => {
        // Non-blocking analytics ping
      });
    };

    sendPing();
    const heartbeat = setInterval(sendPing, 45000);
    return () => clearInterval(heartbeat);
  }, [pathname]);

  return null;
}

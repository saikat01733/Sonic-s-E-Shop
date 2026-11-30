'use client';

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { usePathname } from 'next/navigation';
import ReviewModal from '@/components/common/ReviewModal';
import { useAuth } from '@/hooks/use-auth';
import { OrderItem } from '@/lib/types';

function isOrderDelivered(order: OrderItem): boolean {
  return order.status === 'Completed' || order.status === 'Delivered';
}

function isOrderPending(order: OrderItem): boolean {
  return order.status === 'Pending' || order.status === 'Processing';
}

export default function CompletedOrderReviewPrompt() {
  const pathname = usePathname();
  const { user, isAuthenticated, isAdmin, loading } = useAuth();
  const [promptOrder, setPromptOrder] = useState<OrderItem | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const checkCompletedOrders = useCallback(async () => {
    if (loading || !isAuthenticated || !user || isAdmin) return;
    if (pathname?.startsWith('/admin') || pathname === '/login' || pathname === '/signup') return;

    try {
      const res = await fetch('/api/orders', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json.success || !Array.isArray(json.orders)) return;

      const list: OrderItem[] = json.orders;
      const nextReviewOrder = list.find(o => {
        if (!isOrderDelivered(o) || o.reviewed) return false;
        try {
          return !localStorage.getItem(`sonic_review_prompted_${o.id}`);
        } catch {
          return false;
        }
      });

      if (nextReviewOrder) {
        try {
          localStorage.setItem(`sonic_review_prompted_${nextReviewOrder.id}`, '1');
        } catch {
          // ignore storage errors
        }
        setPromptOrder(nextReviewOrder);
      }

      const hasActivePending = list.some(isOrderPending);
      if (hasActivePending && !pollTimerRef.current) {
        pollTimerRef.current = setInterval(() => {
          checkCompletedOrders();
        }, 25000);
      } else if (!hasActivePending && pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    } catch {
      // silent background check
    }
  }, [loading, isAuthenticated, user, isAdmin, pathname]);

  useEffect(() => {
    checkCompletedOrders();
    const onFocus = () => checkCompletedOrders();
    window.addEventListener('focus', onFocus);

    return () => {
      window.removeEventListener('focus', onFocus);
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [checkCompletedOrders]);

  if (!isAuthenticated || isAdmin) return null;

  return (
    <ReviewModal
      isOpen={Boolean(promptOrder)}
      onClose={() => setPromptOrder(null)}
      order={promptOrder}
      onSubmitted={rev => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('sonic:review-submitted', { detail: rev }));
        }
      }}
    />
  );
}

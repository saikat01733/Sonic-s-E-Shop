'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/common/Navbar';
import InvoiceModal from '@/components/common/InvoiceModal';
import ReviewModal from '@/components/common/ReviewModal';
import { OrderCard } from '@/components/features/orders/order-card';
import { Card } from '@/components/ui/card';
import { Pagination, paginateItems } from '@/components/ui/pagination';
import { useSiteData } from '@/hooks/use-site-data';
import { useLanguage } from '@/hooks/use-language';
import { OrderItem } from '@/lib/types';
import { downloadOrderInvoicePdf } from '@/lib/pdf';
import { Package, Search, RefreshCw } from 'lucide-react';

export default function OrdersPage() {
  const { games, settings } = useSiteData();
  const { t } = useLanguage();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [ordersPage, setOrdersPage] = useState(1);
  const [viewingOrder, setViewingOrder] = useState<OrderItem | null>(null);
  const [reviewingOrder, setReviewingOrder] = useState<OrderItem | null>(null);

  useEffect(() => {
    let active = true;
    const loadOrders = async () => {
      try {
        const res = await fetch('/api/orders', { cache: 'no-store' });
        const json = await res.json();
        if (active && json.success) {
          setOrders(json.orders || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadOrders();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadOrders();
      }
    }, 5000);
    const onFocus = () => loadOrders();
    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const filteredOrders = orders.filter(o => {
    const matchStatus = statusFilter === 'all' || o.status.toLowerCase() === statusFilter.toLowerCase();
    const matchSearch =
      !search ||
      o.id.toLowerCase().includes(search.toLowerCase()) ||
      o.senderLastDigits?.includes(search) ||
      o.customData?.whatsapp?.includes(search) ||
      o.gameName.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar settings={settings} games={games} />

      <main className="flex-1 max-w-6xl mx-auto px-3 sm:px-6 mt-5 sm:mt-8 w-full pb-24 md:pb-12">
        <Card variant="glass" className="p-6 sm:p-8 mb-8 relative overflow-hidden bg-white border-[#E2E8F0]">
          <div className="relative z-10 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-[#E11D48] font-bold text-xs">
                <Package className="w-3.5 h-3.5" />
                <span>{t('navOrders')}</span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[11px]">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Auto-Sync
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-wide">
              {t('orderTrackingTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-[#334155] mt-2 leading-relaxed font-medium">
              {t('orderTrackingSubtitle')}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1">
              {['all', 'pending', 'processing', 'packed', 'shipped', 'delivered', 'completed', 'cancelled'].map(st => (
                <button
                  key={st}
                  onClick={() => { setStatusFilter(st); setOrdersPage(1); }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize transition-all whitespace-nowrap cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#E11D48] text-white shadow-md shadow-rose-500/20'
                      : 'bg-slate-100 border border-[#E2E8F0] text-[#1E293B] hover:text-[#0F172A] hover:bg-slate-200'
                  }`}
                >
                  {st === 'all' ? 'All Orders' : st}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-[#E11D48] absolute left-3.5 top-3" />
              <input
                type="text"
                value={search}
                onChange={e => { setSearch(e.target.value); setOrdersPage(1); }}
                placeholder={t('searchOrderPlaceholder')}
                className="w-full pl-9 pr-3.5 py-2 rounded-2xl bg-white border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#E11D48]"
              />
            </div>
          </div>
        </Card>

        {loading ? (
          <div className="py-20 text-center text-[#0F172A] font-semibold text-xs flex flex-col items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin text-[#E11D48] mb-2" />
            <span>Loading Orders...</span>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-20 text-center text-[#334155] font-semibold text-sm">
            {t('noResults')}
          </div>
        ) : (
          <div className="space-y-6 pb-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginateItems(filteredOrders, ordersPage, 10).map(order => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onViewInvoice={ord => setViewingOrder(ord)}
                  onDownloadPdf={ord => downloadOrderInvoicePdf(ord, settings)}
                  onLeaveReview={ord => setReviewingOrder(ord)}
                />
              ))}
            </div>
            <Pagination
              currentPage={ordersPage}
              totalItems={filteredOrders.length}
              pageSize={10}
              onPageChange={setOrdersPage}
              itemLabel="orders"
            />
          </div>
        )}
      </main>

      {viewingOrder && settings && (
        <InvoiceModal
          order={viewingOrder}
          settings={settings}
          onClose={() => setViewingOrder(null)}
          onOpenReview={() => {
            const ord = viewingOrder;
            setViewingOrder(null);
            setReviewingOrder(ord);
          }}
        />
      )}

      <ReviewModal
        isOpen={Boolean(reviewingOrder)}
        onClose={() => setReviewingOrder(null)}
        order={reviewingOrder}
        games={games}
        onSubmitted={rev => {
          if (rev.orderId) {
            setOrders(prev => prev.map(o => (o.id === rev.orderId ? { ...o, reviewed: true } : o)));
            try {
              localStorage.setItem(`sonic_review_prompted_${rev.orderId}`, '1');
            } catch {
              // ignore
            }
          }
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('sonic:review-submitted', { detail: rev }));
          }
        }}
      />
    </div>
  );
}

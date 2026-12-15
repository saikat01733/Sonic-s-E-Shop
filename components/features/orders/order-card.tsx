'use client';

import React from 'react';
import { OrderItem } from '@/lib/types';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { useLanguage } from '@/hooks/use-language';
import { Clock, CheckCircle2, XCircle, FileText, Star, FileDown } from 'lucide-react';

interface OrderCardProps {
  order: OrderItem;
  onViewInvoice: (order: OrderItem) => void;
  onDownloadPdf?: (order: OrderItem) => void;
  onLeaveReview?: (order: OrderItem) => void;
}

export function OrderCard({ order, onViewInvoice, onDownloadPdf, onLeaveReview }: OrderCardProps) {
  const { t } = useLanguage();
  const isCompleted = order.status === 'Completed' || order.status === 'Delivered';

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> {t('orderStatusCompleted')}
          </span>
        );
      case 'delivered':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" /> Delivered
          </span>
        );
      case 'processing':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200">
            <Clock className="w-3 h-3 animate-spin" /> {t('orderStatusProcessing')}
          </span>
        );
      case 'packed':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
            <Clock className="w-3 h-3" /> Packed
          </span>
        );
      case 'shipped':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
            <Clock className="w-3 h-3" /> Shipped
          </span>
        );
      case 'failed':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
            <XCircle className="w-3 h-3" /> Failed
          </span>
        );
      case 'refunded':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
            <CheckCircle2 className="w-3 h-3" /> Refunded
          </span>
        );
      case 'cancelled':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
            <XCircle className="w-3 h-3" /> {t('orderStatusCancelled')}
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
            <Clock className="w-3 h-3" /> {t('orderStatusPending')}
          </span>
        );
    }
  };

  return (
    <Card variant="glass" hoverable className="p-5 flex flex-col justify-between space-y-4 bg-white border-[#E2E8F0]">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <div>
          <span className="text-[10px] font-mono text-[#475569] block tracking-widest">{t('invoiceId')}</span>
          <span className="text-sm font-black text-[#0F172A] font-mono">{order.id}</span>
        </div>
        {getStatusBadge(order.status)}
      </div>

      <div className="space-y-1.5 text-xs">
        <div className="flex justify-between">
          <span className="text-[#475569] font-medium">{t('gameTitle')}:</span>
          <span className="font-bold text-[#0F172A]">{order.gameName}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#475569] font-medium">{t('packageTitle')}:</span>
          <span className="font-bold text-[#0F172A] truncate max-w-[150px]">
            {order.packages.map(p => p.name).join(', ')}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#475569] font-medium">{t('paymentMethod')}:</span>
          <span className="font-bold text-[#E11D48]">{order.paymentMethod} (..{order.senderLastDigits})</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[#475569] font-medium">{t('orderDate')}:</span>
          <span className="text-[#1E293B] font-medium">{order.date}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
        <div>
          <span className="text-[10px] text-[#475569] font-medium block">{t('totalToPay')}</span>
          <span className="text-base font-black text-emerald-700">{formatCurrency(order.totalAmount)}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {isCompleted && !order.reviewed && onLeaveReview && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => onLeaveReview(order)}
              icon={<Star className="w-3.5 h-3.5 fill-white" />}
            >
              Review
            </Button>
          )}
          {order.reviewed && (
            <span className="px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
              ✓ Reviewed
            </span>
          )}
          {onDownloadPdf && (
            <Button
              variant="glass"
              size="sm"
              onClick={() => onDownloadPdf(order)}
              icon={<FileDown className="w-3.5 h-3.5 text-[#E11D48]" />}
              title="Download Invoice PDF"
            >
              PDF
            </Button>
          )}
          <Button
            variant="glass"
            size="sm"
            onClick={() => onViewInvoice(order)}
            icon={<FileText className="w-3.5 h-3.5" />}
          >
            {t('viewReceipt')}
          </Button>
        </div>
      </div>
    </Card>
  );
}

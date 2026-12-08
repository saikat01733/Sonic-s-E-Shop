'use client';

import React from 'react';
import Link from 'next/link';
import { CouponItem } from '@/lib/types';
import { formatCurrency } from '@/lib/utils';
import { useClipboard } from '@/hooks/use-clipboard';
import { useLanguage } from '@/hooks/use-language';
import { Check, Copy, Tag } from 'lucide-react';

interface CouponTicketProps {
  coupon: CouponItem;
  onCopyNotice?: (code: string) => void;
}

export function CouponTicket({ coupon, onCopyNotice }: CouponTicketProps) {
  const { copy, hasCopied } = useClipboard();
  const { t } = useLanguage();

  const handleCopy = () => {
    copy(coupon.code);
    if (onCopyNotice) onCopyNotice(coupon.code);
  };

  return (
    <div className="relative group overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-sm transition-all duration-300 hover:border-[#E11D48]/50 hover:shadow-md">
      {/* Decorative Perforated Ticket Notches */}
      <div className="coupon-notch-left" />
      <div className="coupon-notch-right" />

      {/* Header: Discount Badge & Min Spend */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          <Tag className="w-3 h-3" />
          <span>{formatCurrency(coupon.discount)} {t('discount')}</span>
        </span>
        <span className="text-[11px] text-[#1E293B] font-bold whitespace-nowrap">
          {t('minSpendText')} {formatCurrency(coupon.minSpend)}
        </span>
      </div>

      {/* Code & 1-Click Copy Bar */}
      <div className="flex items-center justify-between gap-2 bg-[#F7F8FA] p-1.5 pl-3 rounded-xl border border-[#E2E8F0]">
        <span className="font-mono font-black text-sm tracking-wider text-[#0F172A] truncate">
          {coupon.code}
        </span>
        <button
          onClick={handleCopy}
          type="button"
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer flex-shrink-0 text-white-force ${
            hasCopied
              ? 'bg-[#10B981] hover:bg-emerald-600 shadow-sm'
              : 'bg-[#E11D48] hover:bg-[#FF2D55] shadow-sm'
          }`}
        >
          {hasCopied ? (
            <>
              <Check className="w-3.5 h-3.5 text-white-force" />
              <span className="text-white-force">{t('copiedBtn')}</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-white-force" />
              <span className="text-white-force">{t('copyCode')}</span>
            </>
          )}
        </button>
      </div>

      {/* Footer: 1-line Description & Browse link */}
      <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t border-[#E2E8F0] text-[11px] text-[#1E293B]">
        <p className="line-clamp-1 flex-1 leading-tight font-medium text-[#1E293B]">{coupon.description}</p>
        <Link
          href="/games"
          className="text-[#E11D48] hover:text-[#FF2D55] font-extrabold whitespace-nowrap transition-colors flex-shrink-0"
        >
          {t('browseGames')} →
        </Link>
      </div>
    </div>
  );
}

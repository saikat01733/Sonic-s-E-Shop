'use client';

import React from 'react';
import Navbar from '@/components/common/Navbar';
import FloatingToast from '@/components/common/FloatingToast';
import { CouponTicket } from '@/components/features/coupons/coupon-ticket';
import { Card } from '@/components/ui/card';
import { useSiteData } from '@/hooks/use-site-data';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';
import { Tag } from 'lucide-react';
import { CouponItem, GameItem, SiteSettings } from '@/lib/types';

interface CouponsClientProps {
  initialData?: {
    coupons: CouponItem[];
    games: GameItem[];
    settings: SiteSettings;
  };
}

export default function CouponsClient({ initialData }: CouponsClientProps) {
  const { coupons, games, settings } = useSiteData(initialData);
  const { toast, showToast, dismissToast } = useToast();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar settings={settings} games={games} />

      <main className="flex-1 max-w-6xl mx-auto px-3 sm:px-6 mt-5 sm:mt-8 w-full pb-24 md:pb-12">
        <Card variant="glass" className="p-6 sm:p-8 mb-8 relative overflow-hidden bg-white border-[#E2E8F0]">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs mb-3">
              <Tag className="w-3.5 h-3.5" />
              <span>{t('navCoupons')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-wide">
              {t('couponTitle')}
            </h1>
            <p className="text-xs sm:text-sm text-[#334155] mt-2 leading-relaxed font-medium">
              {t('couponSubtitle')}
            </p>
          </div>
        </Card>

        {coupons.length === 0 ? (
          <div className="py-20 text-center text-[#334155] font-semibold text-sm">
            {t('noResults')}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pb-12">
            {coupons.map(coupon => (
              <CouponTicket
                key={coupon.id}
                coupon={coupon}
                onCopyNotice={code =>
                  showToast(t('couponApplied'), `${code} ${t('copiedBtn')}`, '🎟️')
                }
              />
            ))}
          </div>
        )}
      </main>

      <FloatingToast
        toast={toast}
        onClose={dismissToast}
      />
    </div>
  );
}

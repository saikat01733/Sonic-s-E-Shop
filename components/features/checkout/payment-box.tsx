'use client';

import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SiteSettings, CouponItem } from '@/lib/types';
import { Copy, Check, Truck, AlertCircle, Lock } from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useClipboard } from '@/hooks/use-clipboard';
import { useLanguage } from '@/hooks/use-language';

interface PaymentBoxProps {
  settings: SiteSettings;
  subtotal: number;
  appliedCoupon: CouponItem | null;
  isAuthenticated?: boolean;
  isPhysical?: boolean;
  shippingFee?: number;
  enableCod?: boolean;
  initialMethod?: 'bKash' | 'Nagad' | 'COD';
  initialLastDigits?: string;
  initialCouponCode?: string;
  isAccountInfoValid?: boolean;
  missingAccountFields?: string[];
  onApplyCoupon: (code: string) => void;
  onSubmitOrder: (method: 'bKash' | 'Nagad' | 'COD', lastDigits: string) => void;
  isSubmitting: boolean;
}

export function PaymentBox({
  settings,
  subtotal,
  appliedCoupon,
  isAuthenticated = false,
  isPhysical = false,
  shippingFee = 0,
  enableCod = true,
  initialMethod,
  initialLastDigits,
  initialCouponCode,
  isAccountInfoValid = true,
  missingAccountFields = [],
  onApplyCoupon,
  onSubmitOrder,
  isSubmitting,
}: PaymentBoxProps) {
  const [method, setMethod] = useState<'bKash' | 'Nagad' | 'COD'>(isPhysical && enableCod ? 'COD' : 'bKash');
  const [lastDigits, setLastDigits] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const { copy, hasCopied } = useClipboard();
  const { t } = useLanguage();

  useEffect(() => {
    if (initialMethod) setMethod(initialMethod);
    if (initialLastDigits) setLastDigits(initialLastDigits);
    if (initialCouponCode) setCouponCode(initialCouponCode);
  }, [initialMethod, initialLastDigits, initialCouponCode]);

  const num = method === 'bKash' ? settings.bkashNumber : settings.nagadNumber;
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const effectiveShipping = isPhysical && subtotal > 0 ? shippingFee : 0;
  const grandTotal = Math.max(0, subtotal - discount + effectiveShipping);

  const hasValidDigits = method === 'COD' || Boolean(lastDigits && lastDigits.trim().length >= 4);
  const canSubmit = !isSubmitting && (!isAuthenticated || (subtotal > 0 && hasValidDigits));

  return (
    <Card variant="glass" className="p-5 sm:p-6 space-y-5 sticky top-20 border-white/20 [html.light-theme_&]:border-slate-200">
      <div className="flex items-center gap-2.5 border-b border-white/15 [html.light-theme_&]:border-slate-200 pb-3">
        <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-rose-600 to-rose-700 text-white font-black text-xs flex items-center justify-center shadow-lg shadow-rose-600/30">
          ৩
        </div>
        <div>
          <h3 className="text-sm font-extrabold text-white [html.light-theme_&]:text-slate-900">{t('step3PaymentCheckout')}</h3>
          <p className="text-[11px] text-gray-300 [html.light-theme_&]:text-slate-600">{t('paymentMethod')}</p>
        </div>
      </div>

      {/* Payment Tabs: COD (Physical only), bKash, Nagad */}
      <div className={`grid ${isPhysical && enableCod ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
        {isPhysical && enableCod && (
          <button
            type="button"
            onClick={() => setMethod('COD')}
            className={`py-2 px-2 rounded-2xl border font-bold text-xs flex items-center justify-center transition-all cursor-pointer backdrop-blur-xl ${
              method === 'COD'
                ? 'bg-white text-black border-white shadow-xl'
                : 'bg-white/[0.06] border-white/15 text-gray-300 hover:bg-white/[0.12]'
            }`}
          >
            Cash (COD)
          </button>
        )}
        <button
          type="button"
          onClick={() => setMethod('bKash')}
          className={`py-2 px-2 rounded-2xl border font-bold text-xs flex items-center justify-center transition-all cursor-pointer backdrop-blur-xl ${
            method === 'bKash'
              ? 'bg-pink-600 text-white border-pink-400 shadow-xl shadow-pink-600/35 ring-2 ring-pink-500/40'
              : 'bg-white/[0.06] [html.light-theme_&]:bg-slate-100 border-white/15 [html.light-theme_&]:border-slate-200 text-gray-300 [html.light-theme_&]:text-slate-700 hover:bg-white/[0.12]'
          }`}
        >
          {t('bkashPersonal')}
        </button>
        <button
          type="button"
          onClick={() => setMethod('Nagad')}
          className={`py-2 px-2 rounded-2xl border font-bold text-xs flex items-center justify-center transition-all cursor-pointer backdrop-blur-xl ${
            method === 'Nagad'
              ? 'bg-orange-600 text-white border-orange-400 shadow-xl shadow-orange-600/35 ring-2 ring-orange-500/40'
              : 'bg-white/[0.06] [html.light-theme_&]:bg-slate-100 border-white/15 [html.light-theme_&]:border-slate-200 text-gray-300 [html.light-theme_&]:text-slate-700 hover:bg-white/[0.12]'
          }`}
        >
          {t('nagadPersonal')}
        </button>
      </div>

      {method === 'COD' ? (
        <div className="p-3.5 rounded-2xl bg-white/[0.05] border border-white/15 text-xs text-gray-300 space-y-1">
          <div className="font-bold text-white">Cash on Delivery (Pay to Rider)</div>
          <p className="text-[11px] text-gray-400">
            Pay {formatCurrency(grandTotal)} in cash when your gaming gadget arrives at your doorstep.
          </p>
        </div>
      ) : (
        <>
          {/* Send Money Number Card */}
          <div className="p-3.5 rounded-2xl bg-white/[0.06] [html.light-theme_&]:bg-slate-100 border border-white/20 [html.light-theme_&]:border-slate-200 space-y-2 backdrop-blur-2xl">
            <div className="text-[11px] text-gray-300 [html.light-theme_&]:text-slate-600">
              {t('sendMoneyInstruction')}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-base font-black text-white [html.light-theme_&]:text-slate-900 tracking-widest font-mono">{num}</span>
              <button
                type="button"
                onClick={() => copy(num)}
                className="px-3 py-1 rounded-xl bg-white/15 [html.light-theme_&]:bg-white hover:bg-white/25 border border-white/20 [html.light-theme_&]:border-slate-300 text-white [html.light-theme_&]:text-slate-800 text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer"
              >
                {hasCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{hasCopied ? t('copiedBtn') : t('copyBtn')}</span>
              </button>
            </div>
          </div>

          {/* Last Digits / TrxID Input */}
          <Input
            label={t('senderNumberLabel')}
            value={lastDigits}
            onChange={e => setLastDigits(e.target.value)}
            placeholder={t('senderNumberPlaceholder')}
            className="font-mono"
            required
          />
        </>
      )}

      {/* Coupon Box */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-700 block">{t('couponCodeLabel')}</label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={couponCode}
            onChange={e => setCouponCode(e.target.value.toUpperCase())}
            placeholder={t('couponPlaceholder')}
            className="flex-1 py-2 px-3 rounded-2xl bg-white/[0.06] [html.light-theme_&]:bg-slate-50 border border-white/20 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 uppercase placeholder:text-gray-400 focus:outline-none focus:border-rose-500/70 backdrop-blur-xl font-mono"
          />
          <Button
            variant="glass"
            size="sm"
            onClick={() => onApplyCoupon(couponCode)}
            disabled={!couponCode}
          >
            {t('applyCoupon')}
          </Button>
        </div>
        {appliedCoupon && (
          <p className="text-[11px] text-emerald-300 [html.light-theme_&]:text-emerald-700 font-bold flex items-center gap-1">
            ✓ {appliedCoupon.code} - {t('couponApplied')} (-{formatCurrency(appliedCoupon.discount)})
          </p>
        )}
      </div>

      {/* Bill Breakdown */}
      <div className="space-y-2 border-t border-white/15 [html.light-theme_&]:border-slate-200 pt-3 text-xs">
        <div className="flex justify-between text-gray-300 [html.light-theme_&]:text-slate-600">
          <span>{t('subtotal')}</span>
          <span className="font-bold text-white [html.light-theme_&]:text-slate-900">{formatCurrency(subtotal)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-emerald-300 [html.light-theme_&]:text-emerald-700">
            <span>{t('discount')}</span>
            <span className="font-bold">-{formatCurrency(discount)}</span>
          </div>
        )}
        {isPhysical && subtotal > 0 && (
          <div className="flex justify-between text-gray-300 [html.light-theme_&]:text-slate-600">
            <span>Delivery Fee</span>
            <span className="font-bold text-white [html.light-theme_&]:text-slate-900">
              {effectiveShipping === 0 ? 'FREE' : formatCurrency(effectiveShipping)}
            </span>
          </div>
        )}
        <div className="flex justify-between text-sm font-black text-white [html.light-theme_&]:text-slate-900 border-t border-white/15 [html.light-theme_&]:border-slate-200 pt-2">
          <span>{t('totalToPay')}</span>
          <span className="text-emerald-300 [html.light-theme_&]:text-emerald-600 text-base">{formatCurrency(grandTotal)}</span>
        </div>
      </div>

      {/* Login Required Prompt */}
      {!isAuthenticated && (
        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-200 [html.light-theme_&]:text-rose-800 flex items-start gap-2">
          <Lock className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
          <span>
            Login required to order. Clicking the button below takes you to <strong>Sign In / Sign Up</strong> and brings you right back.
          </span>
        </div>
      )}

      {/* Missing Step 1 Account Details Prompt */}
      {isAuthenticated && !isAccountInfoValid && missingAccountFields.length > 0 && (
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 [html.light-theme_&]:text-amber-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <span>
            Complete <strong>Step 1</strong> required info first:{' '}
            <span className="font-bold">{missingAccountFields.join(', ')}</span>
          </span>
        </div>
      )}

      {/* Submit Button */}
      <Button
        variant="primary"
        size="lg"
        onClick={() => onSubmitOrder(method, lastDigits)}
        disabled={!canSubmit}
        loading={isSubmitting}
        className="w-full"
        icon={!isAuthenticated ? <Lock className="w-4 h-4" /> : <Truck className="w-4 h-4" />}
      >
        {isSubmitting
          ? t('placingOrder')
          : !isAuthenticated
          ? 'Login / Sign Up to Order'
          : t('placeOrderNow')}
      </Button>
    </Card>
  );
}

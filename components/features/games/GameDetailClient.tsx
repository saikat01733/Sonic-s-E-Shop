'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import InvoiceModal from '@/components/common/InvoiceModal';
import ReviewModal from '@/components/common/ReviewModal';
import FloatingToast from '@/components/common/FloatingToast';
import { WhatsAppIcon, WHATSAPP_NUMBER_DISPLAY, WHATSAPP_URL } from '@/components/common/WhatsAppFloat';
import { PackageSelector } from '@/components/features/games/package-selector';
import { PaymentBox } from '@/components/features/checkout/payment-box';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';
import { useAuth } from '@/hooks/use-auth';
import { GameItem, PackageItem, SiteSettings, CouponItem, OrderItem } from '@/lib/types';
import { resolveCheckoutFields, validateAccountFields } from '@/lib/order-fields';
import {
  Zap,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  AlertCircle,
} from 'lucide-react';

interface GameDetailClientProps {
  initialGame: GameItem;
  allGames: GameItem[];
  settings: SiteSettings;
  coupons: CouponItem[];
}

export default function GameDetailClient({
  initialGame,
  allGames,
  settings,
  coupons,
}: GameDetailClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const [game] = useState<GameItem>(initialGame);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [selectedPackages, setSelectedPackages] = useState<PackageItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponItem | null>(null);
  const [draftPayment, setDraftPayment] = useState<{ method?: 'bKash' | 'Nagad'; lastDigits?: string; couponCode?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<OrderItem | null>(null);
  const [reviewingOrder, setReviewingOrder] = useState<OrderItem | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const step1Ref = useRef<HTMLDivElement>(null);

  const { toast, showToast, dismissToast } = useToast();
  const { t, locale } = useLanguage();

  const draftStorageKey = `sonic_pending_checkout_${game.slug}`;

  // Restore saved checkout selections after user returns from Login / Signup
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(draftStorageKey);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved.formData && typeof saved.formData === 'object') {
        setFormData(saved.formData);
      }
      if (Array.isArray(saved.packageIds) && saved.packageIds.length > 0) {
        const matched = (game.packages || []).filter(p => saved.packageIds.includes(p.id) && p.stock);
        if (matched.length > 0) setSelectedPackages(matched);
      }
      if (saved.couponCode) {
        const match = coupons.find(c => c.code.toUpperCase() === String(saved.couponCode).toUpperCase() && c.active);
        if (match) setAppliedCoupon(match);
      }
      if (saved.method || saved.lastDigits || saved.couponCode) {
        setDraftPayment({
          method: saved.method,
          lastDigits: saved.lastDigits,
          couponCode: saved.couponCode,
        });
      }
      sessionStorage.removeItem(draftStorageKey);
    } catch {
      // ignore storage errors
    }
  }, [draftStorageKey, game.packages, coupons]);

  const checkoutFields = useMemo(() => resolveCheckoutFields(game), [game]);
  const accountValidation = useMemo(
    () => validateAccountFields(game, formData),
    [game, formData]
  );

  const handleFieldChange = (fieldId: string, value: string) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }));
    setTouchedFields(prev => ({ ...prev, [fieldId]: true }));
  };

  const togglePackage = (pkg: PackageItem) => {
    if (!pkg.stock) {
      showToast(t('outOfStock'), 'This package is currently out of stock!', '⚠️');
      return;
    }
    if (selectedPackages.find(p => p.id === pkg.id)) {
      setSelectedPackages(selectedPackages.filter(p => p.id !== pkg.id));
    } else {
      setSelectedPackages([...selectedPackages, pkg]);
    }
  };

  const subtotal = selectedPackages.reduce((sum, p) => sum + (p.price || 0), 0);

  const handleApplyCoupon = (code: string) => {
    const norm = (code || '').trim().toUpperCase();
    const match = coupons.find(c => c.code.toUpperCase() === norm && c.active);

    if (!match) {
      showToast('Invalid Coupon', 'The coupon code entered is invalid or expired.', '❌');
      return;
    }

    if (subtotal < match.minSpend) {
      showToast('Minimum Spend Required', `Minimum order value for ${match.code} is ৳${match.minSpend}`, '⚠️');
      return;
    }

    setAppliedCoupon(match);
    showToast(t('couponApplied'), `${match.code} applied! Saved ৳${match.discount}`, '🎟️');
  };

  const handleSubmitOrder = async (method: 'bKash' | 'Nagad', lastDigits: string) => {
    if (!game) return;

    if (!isAuthenticated) {
      try {
        sessionStorage.setItem(
          draftStorageKey,
          JSON.stringify({
            formData,
            packageIds: selectedPackages.map(p => p.id),
            method,
            lastDigits,
            couponCode: appliedCoupon?.code || '',
          })
        );
      } catch {
        // ignore storage errors
      }
      showToast('Login Required', 'Please sign in or sign up to complete your order.', '🔒');
      const returnPath = pathname || `/games/${game.slug}`;
      router.push(`/login?redirect=${encodeURIComponent(returnPath)}`);
      return;
    }

    if (!accountValidation.valid) {
      setShowAllErrors(true);
      step1Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast(
        'Account Info Required',
        `Please fill in: ${accountValidation.missingFields.join(', ')}`,
        '⚠️'
      );
      return;
    }

    if (selectedPackages.length === 0) {
      showToast('Select Package', t('selectPackagePrompt'), '⚠️');
      return;
    }

    if (!lastDigits || lastDigits.trim().length < 4) {
      showToast('Missing Payment Info', 'Please enter your last 4 digits or TrxID.', '⚠️');
      return;
    }

    const discount = appliedCoupon ? appliedCoupon.discount : 0;
    const grandTotal = Math.max(0, subtotal - discount);

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: game.id,
          gameName: game.name,
          packageIds: selectedPackages.map(p => p.id),
          packages: selectedPackages,
          totalAmount: grandTotal,
          paymentMethod: method,
          senderLastDigits: lastDigits.trim(),
          couponCode: appliedCoupon?.code,
          customData: accountValidation.normalizedCustomData,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        showToast('Order Placed Successfully!', `Order ID: ${json.order.id}. Delivery in 1-10 mins.`, '✅');
        setViewingOrder(json.order);
        setReviewingOrder(json.order);
        setSelectedPackages([]);
      } else {
        showToast('Order Failed', json.error || 'Failed to place order.', '❌');
      }
    } catch (e: any) {
      showToast('Error', e.message || 'Network error. Please try again.', '❌');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar settings={settings} games={allGames} />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 mt-6 w-full space-y-8 pb-12">
        {/* Widescreen Game Header Banner */}
        <Card variant="glass" className="overflow-hidden p-0 border border-white/20">
          <div className="relative aspect-[21/9] sm:aspect-[24/7] w-full overflow-hidden bg-black/50">
            <img
              src={game.poster}
              alt={game.name}
              className="w-full h-full object-cover"
              onError={(e: any) => (e.target.src = '/banner.webp')}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#06080d] via-black/40 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#06080d]/80 via-transparent to-[#06080d]/80" />

            <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 flex flex-col sm:flex-row sm:items-end justify-between right-4 sm:right-6 gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase text-white shadow-md backdrop-blur-md"
                    style={{ backgroundColor: `${game.badge_color}90`, border: `1px solid ${game.badge_color}` }}
                  >
                    {game.badge}
                  </span>
                  <Badge variant="speed" icon={<Zap className="w-3 h-3 text-cyan-400" />}>
                    {game.delivery_time}
                  </Badge>
                </div>
                <h1 className="text-xl sm:text-3xl font-black text-white">
                  {locale === 'bn' && game.name_bn ? game.name_bn : game.name}
                </h1>
                <p className="text-xs text-gray-200 mt-1 max-w-xl">
                  {game.description}
                </p>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-300 font-bold bg-white/[0.08] px-3 py-1.5 rounded-full border border-white/20 backdrop-blur-xl">
                <ShieldCheck className="w-4 h-4" />
                <span>{t('secureGuaranteed')}</span>
              </div>
            </div>
          </div>
        </Card>

        {/* 2-Column Responsive Layout: Steps on Left, Checkout Box on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column: Step 1 (Account Info) & Step 2 (Package Selector) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Contextual Account Input + Required WhatsApp */}
            <div ref={step1Ref}>
              <Card variant="glass" className="p-5 sm:p-6 space-y-4 border-white/20 [html.light-theme_&]:border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 [html.light-theme_&]:border-slate-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-rose-600 to-rose-700 text-white font-black text-xs flex items-center justify-center shadow-lg shadow-rose-600/30 flex-shrink-0">
                      ১
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-white [html.light-theme_&]:text-slate-900">{t('step1AccountInfo')}</h3>
                      <p className="text-[11px] text-gray-300 [html.light-theme_&]:text-slate-600">
                        {locale === 'bn'
                          ? 'সঠিক গেম আইডি ও আপনার হোয়াটসঅ্যাপ নম্বর দিন'
                          : 'Enter accurate gamer credentials & your WhatsApp number'}
                      </p>
                    </div>
                  </div>

                  {/* Direct Click-to-Talk Support WhatsApp Pill */}
                  <a
                    href={settings?.whatsappUrl || WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-emerald-300 [html.light-theme_&]:text-emerald-700 text-[11px] font-bold transition-all self-start sm:self-auto"
                    title={`Talk on WhatsApp (${WHATSAPP_NUMBER_DISPLAY})`}
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                    <span>WhatsApp: {WHATSAPP_NUMBER_DISPLAY}</span>
                  </a>
                </div>

                <div className={`grid grid-cols-1 ${checkoutFields.length >= 2 ? 'sm:grid-cols-2' : ''} gap-3.5`}>
                  {checkoutFields.map(field => {
                    const fieldError = (showAllErrors || touchedFields[field.id]) ? accountValidation.fieldErrors[field.id] : undefined;
                    return (
                      <div key={field.id} className={field.id === 'whatsapp' && checkoutFields.length === 3 ? 'sm:col-span-2' : ''}>
                        <label className="text-xs font-bold text-gray-200 [html.light-theme_&]:text-slate-800 block mb-1.5">
                          {locale === 'bn' ? field.label_bn : field.label} {field.required && <span className="text-rose-400">*</span>}
                        </label>
                        <input
                          type={field.type}
                          value={formData[field.id] || ''}
                          onChange={e => handleFieldChange(field.id, e.target.value)}
                          onBlur={() => setTouchedFields(prev => ({ ...prev, [field.id]: true }))}
                          placeholder={locale === 'bn' ? field.placeholder_bn : field.placeholder}
                          required={field.required}
                          aria-invalid={Boolean(fieldError)}
                          className={`w-full py-2.5 px-3.5 rounded-2xl bg-white/[0.06] [html.light-theme_&]:bg-slate-50 border text-xs text-white [html.light-theme_&]:text-slate-900 placeholder:text-gray-400 [html.light-theme_&]:placeholder:text-slate-400 focus:outline-none backdrop-blur-xl transition-colors ${
                            field.id === 'uid' || field.id === 'whatsapp' ? 'font-mono' : ''
                          } ${
                            fieldError
                              ? 'border-rose-500 ring-1 ring-rose-500/40'
                              : 'border-white/20 [html.light-theme_&]:border-slate-300 focus:border-rose-500/70'
                          }`}
                        />
                        {fieldError && (
                          <p className="mt-1 text-[11px] font-semibold text-rose-400 [html.light-theme_&]:text-rose-600 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 flex-shrink-0" />
                            <span>{fieldError}</span>
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>

            {/* Step 2: Package Selector Grid */}
            <PackageSelector
              packages={game.packages}
              selectedPackages={selectedPackages}
              onTogglePackage={togglePackage}
            />

            {/* FAQs Accordion */}
            <Card variant="glass" className="p-5 sm:p-6 space-y-3 border-white/20 [html.light-theme_&]:border-slate-200">
              <div className="flex items-center gap-2 border-b border-white/15 [html.light-theme_&]:border-slate-200 pb-2.5 text-sm font-bold text-white [html.light-theme_&]:text-slate-900">
                <HelpCircle className="w-4 h-4 text-cyan-400 [html.light-theme_&]:text-cyan-600" />
                <span>Frequently Asked Questions</span>
              </div>
              {[
                { q: "How long does top-up delivery take?", a: "Most top-ups are processed in 1 to 10 minutes automatically via our priority queue." },
                { q: "Is it 100% safe for my game account?", a: "Yes, all top-ups are 100% genuine and official. Your account will never receive bans or penalties." },
                { q: "What should I do if I sent the wrong TrxID?", a: `Message or talk with our 24/7 WhatsApp support (${WHATSAPP_NUMBER_DISPLAY}) with your Order ID and correct transaction details.` }
              ].map((faq, idx) => (
                <div key={idx} className="border-b border-white/10 [html.light-theme_&]:border-slate-200 last:border-none pb-2">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full flex items-center justify-between text-left py-1 text-xs font-bold text-gray-200 [html.light-theme_&]:text-slate-800 hover:text-white [html.light-theme_&]:hover:text-slate-950 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    {openFaq === idx ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  {openFaq === idx && (
                    <p className="text-[11px] text-gray-300 [html.light-theme_&]:text-slate-600 pt-1 leading-relaxed">{faq.a}</p>
                  )}
                </div>
              ))}
            </Card>
          </div>

          {/* Right Column: Step 3 (Payment Box Sticky) */}
          <div className="lg:col-span-1">
            <PaymentBox
              settings={settings}
              subtotal={subtotal}
              appliedCoupon={appliedCoupon}
              isAuthenticated={isAuthenticated}
              initialMethod={draftPayment.method}
              initialLastDigits={draftPayment.lastDigits}
              initialCouponCode={draftPayment.couponCode}
              isAccountInfoValid={accountValidation.valid}
              missingAccountFields={accountValidation.missingFields}
              onApplyCoupon={handleApplyCoupon}
              onSubmitOrder={handleSubmitOrder}
              isSubmitting={isSubmitting}
            />
          </div>
        </div>
      </main>

      <Footer settings={settings} />

      {/* Digital Receipt Modal */}
      {viewingOrder && settings && (
        <InvoiceModal
          order={viewingOrder}
          settings={settings}
          onClose={() => setViewingOrder(null)}
          onOpenReview={() => {
            setReviewingOrder(viewingOrder);
          }}
        />
      )}

      {/* Post-Order Review Popup */}
      <ReviewModal
        isOpen={Boolean(reviewingOrder)}
        onClose={() => setReviewingOrder(null)}
        order={reviewingOrder}
        games={allGames}
        onSubmitted={rev => {
          setViewingOrder(prev => (prev ? { ...prev, reviewed: true } : null));
          if (rev?.orderId) {
            try {
              localStorage.setItem(`sonic_review_prompted_${rev.orderId}`, '1');
            } catch {
              // ignore storage errors
            }
          }
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('sonic:review-submitted', { detail: rev }));
          }
          showToast('Review Submitted!', 'Thank you for rating your order ⭐', '⭐');
        }}
      />

      {/* Floating Dynamic Island Toast */}
      <FloatingToast
        toast={toast}
        onClose={dismissToast}
      />
    </div>
  );
}

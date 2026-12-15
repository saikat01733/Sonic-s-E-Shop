'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import Navbar from '@/components/common/Navbar';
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
import { useCart } from '@/hooks/use-cart';
import { GameItem, PackageItem, SiteSettings, CouponItem, OrderItem } from '@/lib/types';
import { resolveCheckoutFields, validateAccountFields } from '@/lib/order-fields';
import {
  Zap,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  AlertCircle,
  ShoppingBag,
  Truck,
  Cpu,
  Star,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

interface GameDetailClientProps {
  initialGame: GameItem;
  allGames: GameItem[];
  settings: SiteSettings;
  coupons: CouponItem[];
}

function renderInlineBold(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-extrabold text-[#0F172A]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

function RichFormattedDescription({ content }: { content: string }) {
  const lines = content.split(/\r?\n/).filter(l => l.trim() !== '');
  return (
    <div className="space-y-1.5 text-xs sm:text-sm text-[#1E293B] leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('## ')) {
          return (
            <h4 key={idx} className="text-sm font-black text-[#0F172A] pt-1">
              {renderInlineBold(trimmed.slice(3))}
            </h4>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-[#E11D48] font-black mt-0.5">•</span>
              <span>{renderInlineBold(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
}

export default function GameDetailClient({
  initialGame,
  allGames,
  settings,
  coupons,
}: GameDetailClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const [game] = useState<GameItem>(initialGame);
  const isGadget = game.product_type === 'physical_gadget';
  const galleryImages = useMemo(() => {
    const imgs = [game.poster, ...(game.gallery || [])].filter(Boolean);
    return imgs.length > 0 ? Array.from(new Set(imgs)) : ['/banner.webp'];
  }, [game.poster, game.gallery]);
  const [activeImage, setActiveImage] = useState(galleryImages[0]);

  const [formData, setFormData] = useState<Record<string, string>>({});
  const [shippingName, setShippingName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingZone, setShippingZone] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
  const [shippingCity, setShippingCity] = useState('Dhaka');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingNote, setShippingNote] = useState('');
  const [optionalName, setOptionalName] = useState('');
  const [optionalPhone, setOptionalPhone] = useState('');

  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [selectedPackages, setSelectedPackages] = useState<PackageItem[]>(() => {
    if (isGadget) {
      const first = (game.packages || []).find(p => p.stock !== false);
      return first ? [first] : [];
    }
    return [];
  });
  const [appliedCoupon, setAppliedCoupon] = useState<CouponItem | null>(null);
  const [draftPayment, setDraftPayment] = useState<{ method?: 'bKash' | 'Nagad' | 'COD'; lastDigits?: string; couponCode?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<OrderItem | null>(null);
  const [reviewingOrder, setReviewingOrder] = useState<OrderItem | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showGadgetCheckout, setShowGadgetCheckout] = useState(false);
  const [gadgetTab, setGadgetTab] = useState<'description' | 'specs'>('description');
  const step1Ref = useRef<HTMLDivElement>(null);
  const checkoutSectionRef = useRef<HTMLDivElement>(null);
  const activeImgIdx = Math.max(0, galleryImages.indexOf(activeImage));
  const handlePrevImage = () => {
    const prevIdx = (activeImgIdx - 1 + galleryImages.length) % galleryImages.length;
    setActiveImage(galleryImages[prevIdx]);
  };
  const handleNextImage = () => {
    const nextIdx = (activeImgIdx + 1) % galleryImages.length;
    setActiveImage(galleryImages[nextIdx]);
  };

  useEffect(() => {
    if (user) {
      if (!shippingName && user.name) setShippingName(user.name);
      if (!shippingPhone && user.phone) setShippingPhone(user.phone);
      if (!optionalName && user.name) setOptionalName(user.name);
      if (!optionalPhone && user.phone) setOptionalPhone(user.phone);
    }
  }, [user, shippingName, shippingPhone, optionalName, optionalPhone]);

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

  const shippingFee = useMemo(() => {
    if (!isGadget || subtotal <= 0) return 0;
    const insideFee = Number(settings.insideDhakaDeliveryFee ?? 70);
    const outsideFee = Number(settings.outsideDhakaDeliveryFee ?? 130);
    const freeMin = Number(settings.freeDeliveryMinOrder ?? 0);
    if (freeMin > 0 && subtotal >= freeMin) return 0;
    return shippingZone === 'inside_dhaka' ? insideFee : outsideFee;
  }, [isGadget, subtotal, settings, shippingZone]);

  const handleAddToCart = () => {
    if (selectedPackages.length === 0) {
      showToast('Select Variant', 'Please choose a product variant/option first.', '⚠️');
      return;
    }
    for (const pkg of selectedPackages) {
      if (!pkg.price || pkg.stock === false) continue;
      addItem({
        gameId: game.id,
        slug: game.slug,
        gameName: game.name,
        productType: isGadget ? 'physical' : 'digital',
        packageId: pkg.id,
        packageName: pkg.name,
        price: Number(pkg.price),
        image: activeImage || game.poster,
      });
    }
  };

  const handleSubmitOrder = async (method: 'bKash' | 'Nagad' | 'COD', lastDigits: string) => {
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

    if (isGadget) {
      if (shippingName.trim().length < 2 || shippingPhone.trim().length < 10 || shippingCity.trim().length < 2 || shippingAddress.trim().length < 5) {
        step1Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        showToast('Delivery Info Required', 'Please enter full name, phone, city, and full delivery address.', '⚠️');
        return;
      }
    } else if (!accountValidation.valid) {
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

    if (method !== 'COD' && (!lastDigits || lastDigits.trim().length < 4)) {
      showToast('Missing Payment Info', 'Please enter your last 4 digits or TrxID.', '⚠️');
      return;
    }

    const discount = appliedCoupon ? appliedCoupon.discount : 0;
    const grandTotal = Math.max(0, subtotal - discount + shippingFee);

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: game.id,
          gameName: game.name,
          orderType: isGadget ? 'physical' : 'digital',
          packageIds: selectedPackages.map(p => p.id),
          packages: selectedPackages,
          totalAmount: grandTotal,
          paymentMethod: method,
          senderLastDigits: method === 'COD' ? 'COD' : lastDigits.trim(),
          couponCode: appliedCoupon?.code,
          ...(isGadget
            ? {
                shippingAddress: {
                  fullName: shippingName.trim(),
                  phone: shippingPhone.trim(),
                  zone: shippingZone,
                  city: shippingCity.trim(),
                  address: shippingAddress.trim(),
                  note: shippingNote.trim() || undefined,
                },
              }
            : {
                customData: {
                  ...accountValidation.normalizedCustomData,
                  ...(optionalName.trim() ? { customer_name: optionalName.trim() } : {}),
                  ...(optionalPhone.trim() ? { customer_phone: optionalPhone.trim() } : {}),
                },
              }),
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

      <main className="flex-1 max-w-6xl mx-auto px-3 sm:px-6 mt-4 sm:mt-6 w-full space-y-6 sm:space-y-8 pb-24 md:pb-12">
        {isGadget ? (
          <>
            {/* E-COMMERCE GADGET SHOWCASE: Square Scrollable Gallery + Price + Add to Cart / Buy Now */}
            <Card variant="glass" className="p-4 sm:p-6 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                {/* Left: Clean Square Photo Gallery (No dark overlay) */}
                <div className="md:col-span-5 space-y-3">
                  <div className="relative aspect-square w-full rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#F8FAFC]">
                    <img
                      src={activeImage}
                      alt={game.name}
                      className="w-full h-full object-contain sm:object-cover"
                      onError={(e: any) => (e.target.src = '/banner.webp')}
                    />
                    {galleryImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={handlePrevImage}
                          aria-label="Previous photo"
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 hover:bg-white text-[#0F172A] border border-[#E2E8F0] shadow-md cursor-pointer transition-all"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextImage}
                          aria-label="Next photo"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 hover:bg-white text-[#0F172A] border border-[#E2E8F0] shadow-md cursor-pointer transition-all"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/75 text-white text-white-force text-[11px] font-bold">
                      {activeImgIdx + 1} / {galleryImages.length}
                    </div>
                  </div>

                  {/* Scrollable Square Thumbnails */}
                  {galleryImages.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {galleryImages.map((imgUrl, idx) => (
                        <button
                          key={`${imgUrl}-${idx}`}
                          type="button"
                          onClick={() => setActiveImage(imgUrl)}
                          className={`w-16 h-16 rounded-xl overflow-hidden border-2 flex-shrink-0 cursor-pointer transition-all bg-[#F8FAFC] ${
                            activeImage === imgUrl
                              ? 'border-[#E11D48] shadow-sm'
                              : 'border-[#E2E8F0] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt={`${game.name} photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e: any) => (e.target.src = '/banner.webp')}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right: Product Info, Price, Variants, Add to Cart & Buy Now */}
                <div className="md:col-span-7 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-[#E2E8F0] text-[11px] font-bold text-[#334155] uppercase">
                        {game.category_name || 'Gaming Gadgets'}
                      </span>
                      {game.brand && (
                        <span className="px-2.5 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-[11px] font-extrabold text-[#E11D48]">
                          {game.brand}
                        </span>
                      )}
                      {game.badge && (
                        <span
                          className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase text-white text-white-force"
                          style={{ backgroundColor: game.badge_color || '#E11D48' }}
                        >
                          {game.badge}
                        </span>
                      )}
                    </div>

                    <h1 className="text-xl sm:text-2xl font-black text-[#0F172A] leading-snug">
                      {locale === 'bn' && game.name_bn ? game.name_bn : game.name}
                    </h1>

                    {Number(game.ratingCount || 0) > 0 && (
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map(star => (
                            <Star
                              key={star}
                              className={`w-3.5 h-3.5 ${
                                star <= Math.round(Number(game.ratingAvg || 0))
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span>{Number(game.ratingAvg || 0).toFixed(1)}</span>
                        <span className="text-[#475569]">({game.ratingCount} {game.ratingCount === 1 ? 'Review' : 'Reviews'})</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#334155] font-semibold">
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {game.warranty || 'Official Warranty'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#1E293B] bg-slate-100 border border-[#E2E8F0] px-2.5 py-1 rounded-lg">
                        <Truck className="w-3.5 h-3.5 text-[#E11D48]" />
                        Delivery: {game.delivery_time || '1-3 Days'}
                      </span>
                    </div>

                    {/* Active Price */}
                    {(() => {
                      const activePkg = selectedPackages[0] || (game.packages || [])[0];
                      if (!activePkg) return null;
                      const hasDiscount = activePkg.originalPrice && activePkg.originalPrice > activePkg.price;
                      const discountPct = hasDiscount
                        ? Math.round(((activePkg.originalPrice! - activePkg.price) / activePkg.originalPrice!) * 100)
                        : 0;
                      return (
                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <span className="text-2xl sm:text-3xl font-black text-[#E11D48]">
                            {formatCurrency(activePkg.price)}
                          </span>
                          {hasDiscount && (
                            <>
                              <span className="text-sm text-[#64748B] line-through font-semibold">
                                {formatCurrency(activePkg.originalPrice!)}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-[#E11D48] text-white text-white-force text-[11px] font-black">
                                -{discountPct}% OFF
                              </span>
                            </>
                          )}
                        </div>
                      );
                    })()}

                    {/* Variant / Edition Selector */}
                    {game.packages && game.packages.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-[#E2E8F0]">
                        <div className="text-xs font-extrabold text-[#0F172A]">Select Option / Variant:</div>
                        <div className="flex flex-wrap gap-2">
                          {game.packages.map(pkg => {
                            const isSel = Boolean(selectedPackages.find(p => p.id === pkg.id));
                            const outOfStock = pkg.stock === false;
                            return (
                              <button
                                key={pkg.id}
                                type="button"
                                disabled={outOfStock}
                                onClick={() => setSelectedPackages([pkg])}
                                className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                  outOfStock
                                    ? 'opacity-45 cursor-not-allowed bg-slate-100 border-[#E2E8F0] text-[#64748B]'
                                    : isSel
                                      ? 'bg-[#0F172A] text-white text-white-force border-[#0F172A] shadow-sm'
                                      : 'bg-white border-[#E2E8F0] text-[#1E293B] hover:border-[#E11D48]'
                                }`}
                              >
                                <span>{pkg.name}</span>
                                <span className={`ml-1.5 ${isSel ? 'text-rose-300' : 'text-[#E11D48]'}`}>
                                  ({formatCurrency(pkg.price)})
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons: Add to Cart & Buy Now (Disabled if Out of Stock) */}
                  {(() => {
                    const hasStock = (game.packages || []).some(p => p.stock !== false);
                    return hasStock ? (
                      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E2E8F0]">
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedPackages.length === 0 && game.packages[0]) {
                              setSelectedPackages([game.packages[0]]);
                            }
                            handleAddToCart();
                          }}
                          className="w-full py-3 px-4 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-white-force text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                        >
                          <ShoppingBag className="w-4 h-4" />
                          <span>Add to Cart</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedPackages.length === 0 && game.packages[0]) {
                              setSelectedPackages([game.packages[0]]);
                            }
                            setShowGadgetCheckout(true);
                            setTimeout(() => {
                              checkoutSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }, 80);
                          }}
                          className="w-full py-3 px-4 rounded-xl bg-[#E11D48] hover:bg-[#FF2D55] text-white text-white-force text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-rose-500/20"
                        >
                          <Zap className="w-4 h-4" />
                          <span>Buy Now</span>
                        </button>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-[#E2E8F0]">
                        <div className="w-full py-3 px-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-black text-center">
                          Currently Out of Stock
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </Card>

            {/* Description & Specifications Tabs Card */}
            <Card variant="glass" className="p-0 overflow-hidden bg-white border border-[#E2E8F0] rounded-2xl shadow-sm">
              <div className="grid grid-cols-2 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <button
                  type="button"
                  onClick={() => setGadgetTab('description')}
                  className={`py-3 text-xs sm:text-sm font-extrabold transition-all cursor-pointer border-b-2 ${
                    gadgetTab === 'description'
                      ? 'border-[#E11D48] text-[#E11D48] bg-white'
                      : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Description
                </button>
                <button
                  type="button"
                  onClick={() => setGadgetTab('specs')}
                  className={`py-3 text-xs sm:text-sm font-extrabold transition-all cursor-pointer border-b-2 ${
                    gadgetTab === 'specs'
                      ? 'border-[#E11D48] text-[#E11D48] bg-white'
                      : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Specifications
                </button>
              </div>

              <div className="p-4 sm:p-6">
                {gadgetTab === 'description' ? (
                  game.description ? (
                    <RichFormattedDescription content={game.description} />
                  ) : (
                    <p className="text-xs text-[#64748B]">No additional description provided.</p>
                  )
                ) : (
                  <div className="divide-y divide-[#E2E8F0] text-xs sm:text-sm">
                    {game.brand && (
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-[#64748B] font-semibold">Brand</span>
                        <span className="text-[#0F172A] font-bold text-right">{game.brand}</span>
                      </div>
                    )}
                    <div className="py-2.5 flex items-center justify-between gap-4">
                      <span className="text-[#64748B] font-semibold">Product Type</span>
                      <span className="text-[#0F172A] font-bold text-right">{game.category_name || 'Gaming Gadget'}</span>
                    </div>
                    {game.warranty && (
                      <div className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-[#64748B] font-semibold">Warranty</span>
                        <span className="text-[#0F172A] font-bold text-right">{game.warranty}</span>
                      </div>
                    )}
                    {(game.specs || []).map((spec, idx) => (
                      <div key={idx} className="py-2.5 flex items-center justify-between gap-4">
                        <span className="text-[#64748B] font-semibold">{spec.label}</span>
                        <span className="text-[#0F172A] font-bold text-right">{spec.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </>
        ) : (
        /* Widescreen Digital Game Header Banner */
        <Card variant="glass" className="overflow-hidden p-0 border border-[#E2E8F0] bg-white">
          <div className="dark-surface relative aspect-[21/9] sm:aspect-[24/7] w-full overflow-hidden bg-slate-900">
            <img
              src={activeImage}
              alt={game.name}
              className="w-full h-full object-cover"
              onError={(e: any) => (e.target.src = '/banner.webp')}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/95 via-[#0F172A]/45 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A]/80 via-transparent to-[#0F172A]/70" />

            <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 flex flex-col sm:flex-row sm:items-end justify-between right-4 sm:right-6 gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase text-white shadow-md"
                    style={{ backgroundColor: game.badge_color || '#E11D48' }}
                  >
                    {game.badge || 'INSTANT'}
                  </span>
                  <Badge variant="speed" icon={<Zap className="w-3 h-3 text-[#06B6D4]" />}>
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

              <div className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-300 font-bold bg-black/50 px-3 py-1.5 rounded-full border border-white/20 backdrop-blur-xl">
                <ShieldCheck className="w-4 h-4" />
                <span>{t('secureGuaranteed')}</span>
              </div>
            </div>
          </div>
        </Card>
        )}

        {/* 2-Column Checkout Layout (Always visible for Digital Top-Ups; revealed on Buy Now click for Gadgets) */}
        {(!isGadget || showGadgetCheckout) && (
        <div ref={checkoutSectionRef} className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Left Column: Step 1 (Account Info) & Step 2 (Package Selector) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: Conditional Shipping Info (Physical Gadget) OR Account Info (Digital Top-Up) */}
            <div ref={step1Ref}>
              {isGadget ? (
                <Card variant="glass" className="p-5 sm:p-6 space-y-4 border-[#E2E8F0] bg-white">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-xl bg-[#E11D48] text-white font-black text-xs flex items-center justify-center flex-shrink-0">
                        ১
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-[#0F172A]">Delivery Address &amp; District</h3>
                        <p className="text-[11px] text-[#64748B]">Courier delivery via Pathao / Steadfast / RedX</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShippingZone('inside_dhaka')}
                      className={`p-2.5 rounded-xl border text-xs font-bold text-left cursor-pointer transition-all ${
                        shippingZone === 'inside_dhaka'
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-[#F7F8FA] border-[#E2E8F0] text-[#1E293B]'
                      }`}
                    >
                      <div>Inside Dhaka</div>
                      <div className="text-[10px] opacity-80">৳{Number(settings.insideDhakaDeliveryFee ?? 70)}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShippingZone('outside_dhaka')}
                      className={`p-2.5 rounded-xl border text-xs font-bold text-left cursor-pointer transition-all ${
                        shippingZone === 'outside_dhaka'
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-[#F7F8FA] border-[#E2E8F0] text-[#1E293B]'
                      }`}
                    >
                      <div>Outside Dhaka</div>
                      <div className="text-[10px] opacity-80">৳{Number(settings.outsideDhakaDeliveryFee ?? 130)}</div>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={shippingName}
                      onChange={e => setShippingName(e.target.value)}
                      placeholder="Full Name *"
                      className="w-full py-2.5 px-3.5 rounded-xl bg-[#F7F8FA] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#E11D48]"
                    />
                    <input
                      type="tel"
                      value={shippingPhone}
                      onChange={e => setShippingPhone(e.target.value)}
                      placeholder="Active Phone (01XXXXXXXXX) *"
                      className="w-full py-2.5 px-3.5 rounded-xl bg-[#F7F8FA] border border-[#E2E8F0] text-xs text-[#0F172A] font-mono focus:outline-none focus:border-[#E11D48]"
                    />
                    <input
                      type="text"
                      value={shippingCity}
                      onChange={e => setShippingCity(e.target.value)}
                      placeholder="City / District *"
                      className="w-full py-2.5 px-3.5 rounded-xl bg-[#F7F8FA] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#E11D48]"
                    />
                    <input
                      type="text"
                      value={shippingNote}
                      onChange={e => setShippingNote(e.target.value)}
                      placeholder="Delivery Note (Optional)"
                      className="w-full py-2.5 px-3.5 rounded-xl bg-[#F7F8FA] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#E11D48]"
                    />
                    <textarea
                      rows={2}
                      value={shippingAddress}
                      onChange={e => setShippingAddress(e.target.value)}
                      placeholder="Full Address (House, Road, Area, Thana) *"
                      className="sm:col-span-2 w-full py-2.5 px-3.5 rounded-xl bg-[#F7F8FA] border border-[#E2E8F0] text-xs text-[#0F172A] focus:outline-none focus:border-[#E11D48]"
                    />
                  </div>
                </Card>
              ) : (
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

                {/* Optional Name & Contact Phone for Digital Top-Up Orders */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-200">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1.5">
                      {locale === 'bn' ? 'আপনার নাম (ঐচ্ছিক)' : 'Your Name (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={optionalName}
                      onChange={e => setOptionalName(e.target.value)}
                      placeholder={locale === 'bn' ? 'আপনার নাম লিখুন' : 'e.g. Asif Iqbal'}
                      className="w-full py-2.5 px-3.5 rounded-2xl bg-slate-50 border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-rose-500/70 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-800 block mb-1.5">
                      {locale === 'bn' ? 'ফোন নম্বর (ঐচ্ছিক)' : 'Phone Number (Optional)'}
                    </label>
                    <input
                      type="tel"
                      value={optionalPhone}
                      onChange={e => setOptionalPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full py-2.5 px-3.5 rounded-2xl bg-slate-50 border border-slate-300 text-xs text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:border-rose-500/70 transition-colors"
                    />
                  </div>
                </div>
              </Card>
              )}
            </div>

            {/* Step 2: Package / Variant Selector + Add to Unified Cart (Digital Top-Ups) */}
            {!isGadget && (
              <>
                <PackageSelector
                  packages={game.packages}
                  selectedPackages={selectedPackages}
                  onTogglePackage={togglePackage}
                />

                {selectedPackages.length > 0 && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0F172A] hover:bg-[#E11D48] text-white text-xs font-extrabold transition-colors cursor-pointer shadow-sm"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Add Selected to Shopping Bag</span>
                    </button>
                  </div>
                )}
              </>
            )}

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
              isPhysical={isGadget}
              shippingFee={shippingFee}
              enableCod={settings.enableCodForGadgets !== false}
              initialMethod={draftPayment.method}
              initialLastDigits={draftPayment.lastDigits}
              initialCouponCode={draftPayment.couponCode}
              isAccountInfoValid={
                isGadget
                  ? shippingName.trim().length >= 2 &&
                    shippingPhone.trim().length >= 10 &&
                    shippingCity.trim().length >= 2 &&
                    shippingAddress.trim().length >= 5
                  : accountValidation.valid
              }
              missingAccountFields={isGadget ? ['Delivery Address'] : accountValidation.missingFields}
              onApplyCoupon={handleApplyCoupon}
              onSubmitOrder={handleSubmitOrder}
              isSubmitting={isSubmitting}
            />
          </div>
        </div>
        )}
      </main>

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

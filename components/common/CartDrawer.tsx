'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  Truck,
  Check,
  Copy,
  Lock,
  Gamepad2,
} from 'lucide-react';
import { useCart } from '@/hooks/use-cart';
import { useAuth } from '@/hooks/use-auth';
import { useSiteData } from '@/hooks/use-site-data';
import { useClipboard } from '@/hooks/use-clipboard';
import { formatCurrency } from '@/lib/utils';
import { resolveCheckoutFields } from '@/lib/order-fields';
import { Button } from '@/components/ui/button';
import InvoiceModal from '@/components/common/InvoiceModal';
import ReviewModal from '@/components/common/ReviewModal';
import { OrderItem } from '@/lib/types';

export default function CartDrawer() {
  const router = useRouter();
  const pathname = usePathname();
  const { items, subtotal, totalCount, isOpen, closeCart, updateQuantity, removeItem, clearCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { settings, games } = useSiteData();
  const { copy, hasCopied } = useClipboard();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [zone, setZone] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
  const [city, setCity] = useState('Dhaka');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [digitalInputs, setDigitalInputs] = useState<Record<string, Record<string, string>>>({});
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'bKash' | 'Nagad'>('bKash');
  const [lastDigits, setLastDigits] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [completedOrder, setCompletedOrder] = useState<OrderItem | null>(null);
  const [reviewOrder, setReviewOrder] = useState<OrderItem | null>(null);

  const { hasDigital, hasPhysical, canShowCod, digitalGames } = useMemo(() => {
    const digitalItems = items.filter(i => i.productType === 'digital');
    const physicalItems = items.filter(i => i.productType === 'physical');
    const hasDig = digitalItems.length > 0;
    const hasPhy = physicalItems.length > 0;
    const allowCod = hasPhy && !hasDig && settings.enableCodForGadgets !== false;

    const uniqueDigIds = Array.from(new Set(digitalItems.map(i => i.gameId)));
    const digGames = uniqueDigIds.map(gid => {
      const matched = games.find(g => g.id === gid);
      return matched || ({ id: gid, name: digitalItems.find(i => i.gameId === gid)?.gameName || gid } as any);
    });

    return {
      hasDigital: hasDig,
      hasPhysical: hasPhy,
      canShowCod: allowCod,
      digitalGames: digGames,
    };
  }, [items, games, settings.enableCodForGadgets]);

  useEffect(() => {
    if (!canShowCod && paymentMethod === 'COD') {
      setPaymentMethod('bKash');
    } else if (canShowCod && items.length > 0 && !hasDigital) {
      setPaymentMethod(prev => (prev === 'COD' ? prev : 'COD'));
    }
  }, [canShowCod, hasDigital, items.length, paymentMethod]);

  useEffect(() => {
    if (user) {
      if (!fullName && user.name) setFullName(user.name);
      if (!phone && user.phone) setPhone(user.phone);
    }
  }, [user, fullName, phone]);

  if (pathname?.startsWith('/admin')) return null;

  const insideFee = Number(settings.insideDhakaDeliveryFee ?? 70);
  const outsideFee = Number(settings.outsideDhakaDeliveryFee ?? 130);
  const freeMin = Number(settings.freeDeliveryMinOrder ?? 0);
  const shippingFee =
    !hasPhysical || items.length === 0
      ? 0
      : freeMin > 0 && subtotal >= freeMin
      ? 0
      : zone === 'inside_dhaka'
      ? insideFee
      : outsideFee;
  const grandTotal = subtotal + shippingFee;
  const payNum = paymentMethod === 'bKash' ? settings.bkashNumber : settings.nagadNumber;

  const handleDigitalChange = (gameId: string, fieldId: string, value: string) => {
    setDigitalInputs(prev => ({
      ...prev,
      [gameId]: { ...(prev[gameId] || {}), [fieldId]: value },
    }));
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    if (!isAuthenticated) {
      closeCart();
      router.push(`/login?redirect=${encodeURIComponent(pathname || '/')}`);
      return;
    }

    if (hasDigital) {
      for (const dg of digitalGames) {
        const fields = resolveCheckoutFields(dg);
        const vals = digitalInputs[dg.id] || {};
        for (const f of fields) {
          if (f.required && !(vals[f.id] || '').trim()) {
            setError(`Please enter ${f.label} for ${dg.name}.`);
            return;
          }
        }
      }
    }

    if (hasPhysical) {
      if (fullName.trim().length < 2 || phone.trim().length < 10 || city.trim().length < 2 || address.trim().length < 5) {
        setError('Please fill in your full name, valid phone number, city, and full delivery address.');
        return;
      }
    }

    if (paymentMethod !== 'COD' && lastDigits.trim().length < 4) {
      setError(`Please enter your ${paymentMethod} last 4 digits or TrxID.`);
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: items[0].gameId,
          gameName: items.length === 1 ? items[0].gameName : `${items.length} Store Items`,
          orderType: hasPhysical ? 'physical' : 'digital',
          cartItems: items.map(i => ({
            gameId: i.gameId,
            packageId: i.packageId,
            quantity: i.quantity,
            ...(i.productType === 'digital' ? { customData: digitalInputs[i.gameId] || {} } : {}),
          })),
          paymentMethod: canShowCod ? paymentMethod : paymentMethod === 'COD' ? 'bKash' : paymentMethod,
          senderLastDigits: paymentMethod === 'COD' && canShowCod ? 'COD' : lastDigits.trim(),
          ...(hasPhysical
            ? {
                shippingAddress: {
                  fullName: fullName.trim(),
                  phone: phone.trim(),
                  zone,
                  city: city.trim(),
                  address: address.trim(),
                  note: note.trim() || undefined,
                },
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Could not place order.');
        return;
      }

      clearCart();
      closeCart();
      setCompletedOrder(json.order);
      setReviewOrder(json.order);
    } catch (err: any) {
      setError(err?.message || 'Network error while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-[115] flex justify-end bg-slate-900/40 backdrop-blur-sm">
          <div className="absolute inset-0" onClick={closeCart} />

          {/* Apple-style Floating Liquid Glass Cart Drawer */}
          <div className="relative z-10 w-full max-w-md h-full bg-white/90 backdrop-blur-2xl border-l border-[#E2E8F0] shadow-2xl flex flex-col text-[#0F172A]">
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E11D48] text-white flex items-center justify-center shadow-md shadow-[#E11D48]/25">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black tracking-wide uppercase text-[#0F172A]">Shopping Bag</h2>
                  <p className="text-[11px] text-[#64748B]">
                    {totalCount} {totalCount === 1 ? 'item' : 'items'} •{' '}
                    {hasDigital && hasPhysical ? 'Mixed Cart (Prepaid Only)' : hasPhysical ? 'Physical Gear' : hasDigital ? 'Digital Top-Up' : 'Empty'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="p-2 rounded-full bg-[#F7F8FA] hover:bg-slate-200 text-[#1E293B] transition-colors cursor-pointer"
                aria-label="Close bag"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              {items.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-[#0F172A]">Your bag is empty</p>
                  <p className="text-xs text-[#64748B]">Add gaming gadgets or top-up packages to checkout together.</p>
                </div>
              ) : (
                <>
                  {/* Items List */}
                  <div className="space-y-2.5">
                    {items.map(item => (
                      <div
                        key={`${item.gameId}-${item.packageId}`}
                        className="p-3 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs flex items-center gap-3"
                      >
                        <img
                          src={item.image}
                          alt={item.gameName}
                          className="w-14 h-14 rounded-xl object-cover bg-[#F7F8FA] border border-[#E2E8F0] flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-[#0F172A] truncate">{item.gameName}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${item.productType === 'physical' ? 'bg-slate-100 text-[#1E293B]' : 'bg-cyan-50 text-cyan-700'}`}>
                              {item.productType === 'physical' ? 'Gear' : 'UC'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#64748B] truncate">{item.packageName}</div>
                          <div className="text-xs font-black text-[#E11D48] mt-1">
                            {formatCurrency(item.price * item.quantity)}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => removeItem(item.gameId, item.packageId)}
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <div className="flex items-center gap-1 bg-[#F7F8FA] border border-[#E2E8F0] rounded-lg px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.gameId, item.packageId, item.quantity - 1)}
                              className="p-0.5 text-[#1E293B] hover:text-[#E11D48] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-xs font-bold px-1.5">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.gameId, item.packageId, item.quantity + 1)}
                              className="p-0.5 text-[#1E293B] hover:text-[#E11D48] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Checkout Form */}
                  <form id="cart-checkout-form" onSubmit={handlePlaceOrder} className="space-y-4 pt-2 border-t border-[#E2E8F0]">
                    {error && (
                      <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
                        {error}
                      </div>
                    )}

                    {/* Conditional Digital Player ID / Account Info */}
                    {hasDigital && (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#0F172A]">
                          <Gamepad2 className="w-4 h-4 text-[#E11D48]" />
                          <span>Top-Up Account Details</span>
                        </div>
                        {digitalGames.map(dg => {
                          const fields = resolveCheckoutFields(dg);
                          const vals = digitalInputs[dg.id] || {};
                          return (
                            <div key={dg.id} className="p-3 rounded-2xl bg-white border border-[#E2E8F0] space-y-2">
                              <div className="text-[11px] font-extrabold text-[#0F172A]">{dg.name}</div>
                              {fields.map(f => (
                                <input
                                  key={f.id}
                                  type={f.type}
                                  required={f.required}
                                  value={vals[f.id] || ''}
                                  onChange={e => handleDigitalChange(dg.id, f.id, e.target.value)}
                                  placeholder={`${f.label}${f.required ? ' *' : ''}`}
                                  className="w-full px-3 py-2 rounded-xl bg-[#F7F8FA] border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#E11D48]"
                                />
                              ))}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Conditional Physical Shipping Info */}
                    {hasPhysical && (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#0F172A]">
                          <Truck className="w-4 h-4 text-[#E11D48]" />
                          <span>Delivery Address (District-Based)</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setZone('inside_dhaka')}
                            className={`p-2 rounded-xl border text-[11px] font-bold text-left cursor-pointer transition-all ${
                              zone === 'inside_dhaka'
                                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                : 'bg-white border-[#E2E8F0] text-[#1E293B]'
                            }`}
                          >
                            <div>Inside Dhaka</div>
                            <div className="text-[10px] opacity-80">Delivery ৳{insideFee}</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setZone('outside_dhaka')}
                            className={`p-2 rounded-xl border text-[11px] font-bold text-left cursor-pointer transition-all ${
                              zone === 'outside_dhaka'
                                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                : 'bg-white border-[#E2E8F0] text-[#1E293B]'
                            }`}
                          >
                            <div>Outside Dhaka</div>
                            <div className="text-[10px] opacity-80">Delivery ৳{outsideFee}</div>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Full Name *"
                            value={fullName}
                            onChange={e => setFullName(e.target.value)}
                            required
                            className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#E11D48]"
                          />
                          <input
                            type="tel"
                            placeholder="Phone (01XXXXXXXXX) *"
                            value={phone}
                            onChange={e => setPhone(e.target.value)}
                            required
                            className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#E11D48]"
                          />
                        </div>

                        <input
                          type="text"
                          placeholder="City / District (e.g. Dhaka, Chattogram) *"
                          value={city}
                          onChange={e => setCity(e.target.value)}
                          required
                          className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#E11D48]"
                        />

                        <textarea
                          rows={2}
                          placeholder="Full Address (House, Road, Area, Thana) *"
                          value={address}
                          onChange={e => setAddress(e.target.value)}
                          required
                          className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#E11D48]"
                        />

                        <input
                          type="text"
                          placeholder="Order Note (Optional)"
                          value={note}
                          onChange={e => setNote(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-white border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#E11D48]"
                        />
                      </div>
                    )}

                    {/* Payment Method (COD only when pure physical cart!) */}
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase tracking-wider text-[#0F172A]">
                          Payment Method
                        </span>
                        {hasDigital && hasPhysical && (
                          <span className="text-[10px] font-bold text-amber-600">
                            COD disabled for mixed UC cart
                          </span>
                        )}
                      </div>

                      <div className={`grid ${canShowCod ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                        {canShowCod && (
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('COD')}
                            className={`py-2 px-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${
                              paymentMethod === 'COD'
                                ? 'bg-[#E11D48] text-white border-[#E11D48] shadow'
                                : 'bg-white border-[#E2E8F0] text-[#1E293B]'
                            }`}
                          >
                            Cash (COD)
                          </button>
                        )}
                        {(['bKash', 'Nagad'] as const).map(pm => (
                          <button
                            key={pm}
                            type="button"
                            onClick={() => setPaymentMethod(pm)}
                            className={`py-2 px-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${
                              paymentMethod === pm
                                ? 'bg-[#E11D48] text-white border-[#E11D48] shadow'
                                : 'bg-white border-[#E2E8F0] text-[#1E293B]'
                            }`}
                          >
                            {pm}
                          </button>
                        ))}
                      </div>

                      {paymentMethod !== 'COD' && (
                        <div className="p-3 rounded-2xl bg-white border border-[#E2E8F0] space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#64748B]">Send Money ({paymentMethod}):</span>
                            <button
                              type="button"
                              onClick={() => copy(payNum)}
                              className="inline-flex items-center gap-1 font-mono font-bold text-[#0F172A] cursor-pointer"
                            >
                              <span>{payNum}</span>
                              {hasCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="Last 4 digits or TrxID *"
                            value={lastDigits}
                            onChange={e => setLastDigits(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[#F7F8FA] border border-[#E2E8F0] text-xs text-[#0F172A] font-mono placeholder:text-[#64748B] focus:outline-none focus:border-[#E11D48]"
                          />
                        </div>
                      )}
                    </div>
                  </form>
                </>
              )}
            </div>

            {/* Footer Checkout CTA */}
            {items.length > 0 && (
              <div className="p-4 sm:p-5 border-t border-[#E2E8F0] space-y-3 bg-white">
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-[#64748B]">
                    <span>Subtotal</span>
                    <span className="font-bold text-[#0F172A]">{formatCurrency(subtotal)}</span>
                  </div>
                  {hasPhysical && (
                    <div className="flex justify-between text-[#64748B]">
                      <span>Delivery ({zone === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})</span>
                      <span className="font-bold text-[#0F172A]">{shippingFee === 0 ? 'FREE' : formatCurrency(shippingFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-black text-[#0F172A] pt-1 border-t border-[#E2E8F0]">
                    <span>Total Payable</span>
                    <span className="text-[#E11D48]">{formatCurrency(grandTotal)}</span>
                  </div>
                </div>

                <Button
                  type="submit"
                  form="cart-checkout-form"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  icon={!isAuthenticated ? <Lock className="w-4 h-4" /> : undefined}
                  className="w-full"
                >
                  {isAuthenticated
                    ? `Confirm Order (${formatCurrency(grandTotal)})`
                    : 'Login / Sign Up to Checkout'}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {completedOrder && (
        <InvoiceModal
          order={completedOrder}
          settings={settings}
          onClose={() => setCompletedOrder(null)}
          onOpenReview={() => setReviewOrder(completedOrder)}
        />
      )}

      <ReviewModal
        isOpen={Boolean(reviewOrder)}
        onClose={() => setReviewOrder(null)}
        order={reviewOrder}
        games={games}
        onSubmitted={rev => {
          setCompletedOrder(prev => (prev ? { ...prev, reviewed: true } : null));
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('sonic:review-submitted', { detail: rev }));
          }
        }}
      />
    </>
  );
}

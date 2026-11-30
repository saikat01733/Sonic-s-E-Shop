'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { Star, ShieldCheck, ArrowRight, MessageSquareQuote, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { ReviewItem } from '@/lib/types';

interface ReviewsSliderSectionProps {
  initialReviews?: ReviewItem[];
}

export function ReviewsSliderSection({ initialReviews = [] }: ReviewsSliderSectionProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    if (initialReviews.length === 0) {
      fetch('/api/reviews')
        .then(r => r.json())
        .then(json => {
          if (json.success && Array.isArray(json.reviews)) {
            setReviews(json.reviews);
          }
        })
        .catch(() => {});
    }

    const onReviewSubmitted = (e: Event) => {
      const customEvent = e as CustomEvent<ReviewItem>;
      const next = customEvent.detail;
      if (next?.id) {
        setReviews(prev => [next, ...prev.filter(r => r.id !== next.id)]);
      }
    };
    window.addEventListener('sonic:review-submitted', onReviewSubmitted);
    return () => window.removeEventListener('sonic:review-submitted', onReviewSubmitted);
  }, [initialReviews]);

  // Ensure every review in the UI has a unique ID (no duplicate cards)
  const uniqueReviews = useMemo(() => {
    const seen = new Set<string>();
    return reviews.filter(r => {
      if (!r?.id || seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });
  }, [reviews]);

  const stats = useMemo(() => {
    const total = uniqueReviews.length;
    const avg =
      total > 0
        ? (uniqueReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / total).toFixed(1)
        : '5.0';
    return { total, avg };
  }, [uniqueReviews]);

  // Only enable the infinite marquee loop once at least 4 distinct reviews exist,
  // so 1–3 reviews never show repeated copies side by side on screen.
  const useMarquee = uniqueReviews.length >= 4;

  const marqueeDuration = useMemo(() => {
    const count = Math.max(uniqueReviews.length, 4);
    return `${Math.min(Math.max(count * 7, 26), 65)}s`;
  }, [uniqueReviews.length]);

  const renderReviewCard = (rev: ReviewItem, key: string, cardClassName: string) => (
    <Card
      key={key}
      variant="glass"
      hoverable
      className={`${cardClassName} p-4 sm:p-5 flex flex-col justify-between space-y-3 border-white/15 [html.light-theme_&]:border-slate-200`}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-rose-600 to-cyan-600 flex items-center justify-center text-white font-black text-xs flex-shrink-0 overflow-hidden border border-white/25 shadow-sm">
              {rev.customerAvatar ? (
                <img
                  src={rev.customerAvatar}
                  alt={rev.customerName}
                  className="w-full h-full object-cover"
                />
              ) : (
                rev.customerName.charAt(0).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-white [html.light-theme_&]:text-slate-900 truncate">
                {rev.customerName}
              </div>
              <div className="text-[10px] text-gray-400 font-mono truncate">
                {rev.dateStr}
              </div>
            </div>
          </div>

          {rev.verifiedPurchase && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 [html.light-theme_&]:text-emerald-700 text-[9px] font-extrabold flex-shrink-0">
              <ShieldCheck className="w-2.5 h-2.5" />
              Verified
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map(s => (
            <Star
              key={s}
              className={`w-3.5 h-3.5 ${s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-600'}`}
            />
          ))}
        </div>

        <p className="text-xs text-gray-200 [html.light-theme_&]:text-slate-700 leading-relaxed line-clamp-3">
          &ldquo;{rev.comment}&rdquo;
        </p>

        {rev.reviewImage && (
          <button
            type="button"
            onClick={() => setLightboxImage(rev.reviewImage || null)}
            className="block w-full rounded-xl overflow-hidden border border-white/15 [html.light-theme_&]:border-slate-200 bg-black/30 hover:opacity-95 transition-opacity cursor-zoom-in"
          >
            <img
              src={rev.reviewImage}
              alt={`Review by ${rev.customerName}`}
              className="w-full h-28 object-cover"
            />
          </button>
        )}
      </div>

      {(rev.gameName || rev.orderId) && (
        <div className="pt-2.5 border-t border-white/10 [html.light-theme_&]:border-slate-200 flex items-center justify-between gap-2 text-[10px] text-gray-400">
          <span className="font-bold text-rose-400 [html.light-theme_&]:text-rose-600 truncate">
            {rev.gameName}
            {rev.packageName ? ` • ${rev.packageName}` : ''}
          </span>
          {rev.orderId && <span className="font-mono flex-shrink-0">#{rev.orderId}</span>}
        </div>
      )}
    </Card>
  );

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 [html.light-theme_&]:border-black/10 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 [html.light-theme_&]:text-amber-600">
              <Star className="w-4 h-4 fill-amber-400" />
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white [html.light-theme_&]:text-slate-900 tracking-wide">
              Customer Reviews
            </h2>
            {stats.total > 0 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 [html.light-theme_&]:text-amber-700 text-[11px] font-extrabold">
                <span>★ {stats.avg}</span>
                <span className="opacity-60">•</span>
                <span>{stats.total} Verified</span>
              </span>
            )}
          </div>
          <p className="text-xs text-gray-300 [html.light-theme_&]:text-slate-600 mt-1">
            Real feedback from gamers who completed top-up orders on Sonic&apos;s E-Shop
          </p>
        </div>

        <Link
          href="/reviews"
          className="text-xs font-extrabold text-rose-400 hover:text-rose-300 [html.light-theme_&]:text-rose-600 flex items-center gap-1 group transition-colors self-start sm:self-auto"
        >
          <span>View All Reviews</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {uniqueReviews.length === 0 ? (
        <Card variant="glass" className="p-6 text-center space-y-2 border-white/15 [html.light-theme_&]:border-slate-200">
          <MessageSquareQuote className="w-8 h-8 text-amber-400 mx-auto" />
          <div className="text-sm font-black text-white [html.light-theme_&]:text-slate-900">
            Verified Customer Reviews Coming Live
          </div>
          <p className="text-xs text-gray-300 [html.light-theme_&]:text-slate-600 max-w-md mx-auto">
            Order আপনার অ্যাকাউন্টে ডেলিভারি হওয়ার পর রিভিউ পপআপ থেকে আপনার অভিজ্ঞতা শেয়ার করুন — আপনার রিভিউ এখানে লাইভ স্লাইড হবে!
          </p>
        </Card>
      ) : useMarquee ? (
        <div className="overflow-hidden reviews-fade-mask py-1">
          <div
            className="animate-reviews-marquee gap-4"
            style={{ '--reviews-duration': marqueeDuration } as React.CSSProperties}
          >
            {[...uniqueReviews, ...uniqueReviews].map((rev, idx) =>
              renderReviewCard(rev, `${rev.id}-${idx}`, 'w-[285px] sm:w-[330px] flex-shrink-0')
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-4">
          {uniqueReviews.map(rev =>
            renderReviewCard(rev, rev.id, 'w-full sm:w-[340px] flex-shrink-0')
          )}
        </div>
      )}

      {/* Lightbox Photo Preview */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[130] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            aria-label="Close image preview"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Customer review photo"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain border border-white/20 shadow-2xl"
          />
        </div>
      )}
    </section>
  );
}

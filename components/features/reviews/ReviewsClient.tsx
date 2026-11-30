'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import ReviewModal from '@/components/common/ReviewModal';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pagination, paginateItems } from '@/components/ui/pagination';
import { useSiteData } from '@/hooks/use-site-data';
import { GameItem, ReviewItem, SiteSettings } from '@/lib/types';
import { Star, ShieldCheck, MessageSquarePlus, RefreshCw, X } from 'lucide-react';

interface ReviewsClientProps {
  initialReviews?: ReviewItem[];
  initialData?: {
    games: GameItem[];
    settings: SiteSettings;
  };
}

export default function ReviewsClient({ initialReviews = [], initialData }: ReviewsClientProps) {
  const { games, settings } = useSiteData(initialData);
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [loading, setLoading] = useState(initialReviews.length === 0);
  const [starFilter, setStarFilter] = useState<number | 'all'>('all');
  const [gameFilter, setGameFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/reviews')
      .then(r => r.json())
      .then(json => {
        if (json.success) {
          setReviews(json.reviews || []);
        }
      })
      .catch(e => console.error('Failed to fetch reviews:', e))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const total = reviews.length;
    const avg = total > 0
      ? Number((reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / total).toFixed(1))
      : 5.0;
    const byStar: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const k = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5)));
      byStar[k] = (byStar[k] || 0) + 1;
    }
    return { total, avg, byStar };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    return reviews.filter(r => {
      const matchStar = starFilter === 'all' || Math.round(r.rating) === starFilter;
      const matchGame = gameFilter === 'all' || r.gameId === gameFilter || r.gameName === gameFilter;
      return matchStar && matchGame;
    });
  }, [reviews, starFilter, gameFilter]);

  const paginatedReviews = paginateItems(filteredReviews, page, 10);

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar settings={settings} games={games} />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 mt-8 w-full space-y-8 pb-12">
        {/* Hero Rating Summary Card */}
        <Card variant="glass" className="p-6 sm:p-8 border-white/20 [html.light-theme_&]:border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 [html.light-theme_&]:text-amber-700 font-bold text-xs">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>Verified Gamer Reviews</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white [html.light-theme_&]:text-slate-900 tracking-tight">
                Customer Reviews &amp; Ratings
              </h1>
              <p className="text-xs sm:text-sm text-gray-300 [html.light-theme_&]:text-slate-600 leading-relaxed max-w-xl">
                আমাদের কাস্টমারদের বাস্তব অভিজ্ঞতা ও রেটিং দেখুন। অর্ডার সম্পন্ন করার পর আপনিও নিজের রিভিউ দিতে পারবেন!
              </p>
              <div className="pt-1">
                <Button
                  variant="primary"
                  size="md"
                  icon={<MessageSquarePlus className="w-4 h-4" />}
                  onClick={() => setIsReviewModalOpen(true)}
                >
                  Write a Review
                </Button>
              </div>
            </div>

            {/* Rating Breakdown */}
            <div className="lg:col-span-5 p-4 rounded-2xl bg-white/[0.04] [html.light-theme_&]:bg-slate-50 border border-white/10 [html.light-theme_&]:border-slate-200 flex flex-col sm:flex-row items-center gap-5">
              <div className="text-center flex-shrink-0">
                <div className="text-4xl font-black text-white [html.light-theme_&]:text-slate-900">{stats.avg}</div>
                <div className="flex items-center justify-center gap-0.5 mt-1">
                  {[1, 2, 3, 4, 5].map(s => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${s <= Math.round(stats.avg) ? 'fill-amber-400 text-amber-400' : 'text-gray-500'}`}
                    />
                  ))}
                </div>
                <div className="text-[11px] text-gray-400 [html.light-theme_&]:text-slate-500 mt-1 font-bold">
                  {stats.total} {stats.total === 1 ? 'Review' : 'Reviews'}
                </div>
              </div>

              <div className="flex-1 w-full space-y-1.5 text-[11px]">
                {[5, 4, 3, 2, 1].map(star => {
                  const count = stats.byStar[star] || 0;
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div key={star} className="flex items-center gap-2">
                      <span className="w-6 font-bold text-gray-300 [html.light-theme_&]:text-slate-700">{star}★</span>
                      <div className="flex-1 h-2 rounded-full bg-white/10 [html.light-theme_&]:bg-slate-200 overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-6 text-right text-gray-400 [html.light-theme_&]:text-slate-500 font-mono">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Filter Strip */}
          <div className="mt-6 pt-5 border-t border-white/15 [html.light-theme_&]:border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(['all', 5, 4, 3, 2, 1] as const).map(st => (
                <button
                  key={String(st)}
                  type="button"
                  onClick={() => { setStarFilter(st); setPage(1); }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-all ${
                    starFilter === st
                      ? 'bg-rose-600 text-white shadow-md'
                      : 'bg-white/[0.06] [html.light-theme_&]:bg-slate-100 border border-white/15 [html.light-theme_&]:border-slate-200 text-gray-300 [html.light-theme_&]:text-slate-700 hover:bg-white/15'
                  }`}
                >
                  {st === 'all' ? 'All Ratings' : `${st} ★`}
                </button>
              ))}
            </div>

            <select
              value={gameFilter}
              onChange={e => { setGameFilter(e.target.value); setPage(1); }}
              className="px-3 py-1.5 rounded-xl bg-white/[0.08] [html.light-theme_&]:bg-slate-100 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 font-bold"
            >
              <option value="all" className="bg-[#0b172a] text-white">All Games</option>
              {games.map(g => (
                <option key={g.id} value={g.id} className="bg-[#0b172a] text-white">{g.name}</option>
              ))}
            </select>
          </div>
        </Card>

        {/* Reviews Grid */}
        {loading ? (
          <div className="py-16 text-center text-white text-xs flex flex-col items-center justify-center">
            <RefreshCw className="w-6 h-6 animate-spin text-rose-500 mb-2" />
            <span>Loading Reviews...</span>
          </div>
        ) : filteredReviews.length === 0 ? (
          <Card variant="glass" className="p-10 text-center space-y-3 border-white/15">
            <Star className="w-10 h-10 text-amber-400 mx-auto opacity-80" />
            <h3 className="text-base font-black text-white [html.light-theme_&]:text-slate-900">
              No reviews match this filter yet
            </h3>
            <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">
              Be the first to share your experience with Sonic&apos;s E-Shop!
            </p>
            <Button variant="primary" size="sm" onClick={() => setIsReviewModalOpen(true)}>
              Write First Review
            </Button>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedReviews.map(rev => (
                <Card key={rev.id} variant="glass" className="p-5 flex flex-col justify-between space-y-3 border-white/15 [html.light-theme_&]:border-slate-200">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-rose-600 to-cyan-600 flex items-center justify-center text-white font-black text-xs flex-shrink-0 overflow-hidden border border-white/20">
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
                          <div className="text-[10px] text-gray-400 font-mono">{rev.dateStr}</div>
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

                    <p className="text-xs text-gray-200 [html.light-theme_&]:text-slate-700 leading-relaxed">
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
                          alt={`Review photo by ${rev.customerName}`}
                          className="w-full h-40 object-cover"
                        />
                      </button>
                    )}
                  </div>

                  {(rev.gameName || rev.orderId) && (
                    <div className="pt-2.5 border-t border-white/10 [html.light-theme_&]:border-slate-200 flex items-center justify-between text-[10px] text-gray-400">
                      <span className="font-bold text-rose-400 [html.light-theme_&]:text-rose-600 truncate">
                        {rev.gameName}{rev.packageName ? ` • ${rev.packageName}` : ''}
                      </span>
                      {rev.orderId && <span className="font-mono flex-shrink-0">#{rev.orderId}</span>}
                    </div>
                  )}
                </Card>
              ))}
            </div>

            <Pagination
              currentPage={page}
              totalItems={filteredReviews.length}
              pageSize={10}
              onPageChange={setPage}
              itemLabel="reviews"
            />
          </div>
        )}
      </main>

      <Footer settings={settings} />

      <ReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        games={games}
        onSubmitted={newRev => {
          setReviews(prev => [newRev, ...prev]);
        }}
      />

      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            aria-label="Close photo"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt="Full size review"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}

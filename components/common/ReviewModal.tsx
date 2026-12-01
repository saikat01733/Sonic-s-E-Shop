'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Star, X, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ImageUploader } from '@/components/common/ImageUploader';
import { GameItem, OrderItem, ReviewItem } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  order?: OrderItem | null;
  games?: GameItem[];
  onSubmitted?: (review: ReviewItem) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent!',
};

const QUICK_TAGS = [
  'Super fast delivery ⚡',
  '100% trusted & safe ✅',
  'Best price in BD 🔥',
  'Great WhatsApp support 💬',
];

export default function ReviewModal({
  isOpen,
  onClose,
  order,
  games = [],
  onSubmitted,
}: ReviewModalProps) {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [selectedGameId, setSelectedGameId] = useState('');
  const [orderIdInput, setOrderIdInput] = useState('');
  const [comment, setComment] = useState('');
  const [reviewImage, setReviewImage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedReview, setSubmittedReview] = useState<ReviewItem | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setRating(5);
    setHoveredStar(null);
    setError('');
    setSubmittedReview(null);
    setComment('');
    setReviewImage('');
    setCustomerName(user?.name || '');
    setOrderIdInput(order?.id || '');
    setSelectedGameId(order?.gameId || '');
  }, [isOpen, order, user]);

  if (!isOpen) return null;

  const activeRating = hoveredStar ?? rating;

  const handleAppendTag = (tag: string) => {
    setComment(prev => {
      if (prev.includes(tag)) return prev;
      return prev.trim() ? `${prev.trim()} • ${tag}` : tag;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedName = customerName.trim() || user?.name || 'Verified Gamer';
    const finalComment =
      comment.trim() || `${rating}★ ${RATING_LABELS[rating]} — Fast & Trusted Top-Up!`;
    if (resolvedName.length < 2) {
      setError('Please enter your name (min 2 characters).');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const matchedGame = games.find(g => g.id === selectedGameId);
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order?.id || orderIdInput.trim() || undefined,
          customerName: resolvedName,
          customerAvatar: user?.avatar || '',
          gameId: order?.gameId || matchedGame?.id || undefined,
          gameName: order?.gameName || matchedGame?.name || undefined,
          rating,
          comment: finalComment,
          reviewImage: reviewImage.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Could not submit review.');
        return;
      }
      setSubmittedReview(json.review);
      if (onSubmitted) onSubmitted(json.review);
    } catch (err: any) {
      setError(err?.message || 'Network error while submitting review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md rounded-3xl bg-[#0a1222] [html.light-theme_&]:bg-white border border-white/20 [html.light-theme_&]:border-slate-200 p-5 sm:p-6 shadow-2xl text-white [html.light-theme_&]:text-slate-900 max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 [html.light-theme_&]:bg-slate-100 hover:bg-white/20 text-gray-300 [html.light-theme_&]:text-slate-600 transition-colors cursor-pointer"
          aria-label="Close Review Popup"
        >
          <X className="w-4 h-4" />
        </button>

        {submittedReview ? (
          <div className="text-center space-y-4 py-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-black">Thank You for Your Review!</h3>
              <p className="text-xs text-gray-300 [html.light-theme_&]:text-slate-600 mt-1">
                আপনার মূল্যবান {submittedReview.rating}★ রিভিউটি সফলভাবে প্রকাশিত হয়েছে।
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-white/[0.04] [html.light-theme_&]:bg-slate-50 border border-white/10 [html.light-theme_&]:border-slate-200 text-left text-xs space-y-1">
              <div className="flex items-center gap-1 text-amber-400">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`w-3.5 h-3.5 ${i < submittedReview.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-600'}`} />
                ))}
              </div>
              <p className="text-gray-200 [html.light-theme_&]:text-slate-700 italic">&ldquo;{submittedReview.comment}&rdquo;</p>
              {submittedReview.reviewImage && (
                <img
                  src={submittedReview.reviewImage}
                  alt="Uploaded review"
                  className="mt-2 h-28 w-full object-cover rounded-xl border border-white/10"
                />
              )}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Button variant="ghost" size="md" onClick={onClose} className="flex-1">
                Close
              </Button>
              <Link
                href="/reviews"
                onClick={onClose}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black transition-colors"
              >
                <span>All Reviews</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1 pr-6">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 [html.light-theme_&]:text-amber-700 text-[10px] font-black uppercase">
                <Sparkles className="w-3 h-3" />
                <span>Rate Your Experience</span>
              </div>
              <h3 className="text-lg font-black">
                {order
                  ? order.status === 'Completed' || order.status === 'Delivered'
                    ? 'Order Completed! Share a Review'
                    : 'Order Placed! Share a Quick Review ⭐'
                  : 'Write a Customer Review'}
              </h3>
              <p className="text-xs text-gray-400 [html.light-theme_&]:text-slate-600">
                {order
                  ? `Order #${order.id} • ${order.gameName} (${order.packages.map(p => p.name).join(', ')})`
                  : 'আপনার অভিজ্ঞতা শেয়ার করুন যাতে অন্য গেমাররা উপকৃত হয়।'}
              </p>
            </div>

            {/* Interactive 5-Star Rating */}
            <div className="p-3.5 rounded-2xl bg-white/[0.04] [html.light-theme_&]:bg-slate-50 border border-white/10 [html.light-theme_&]:border-slate-200 text-center space-y-2">
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map(star => {
                  const filled = star <= activeRating;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoveredStar(star)}
                      onMouseLeave={() => setHoveredStar(null)}
                      onClick={() => setRating(star)}
                      className="p-1 transition-transform hover:scale-125 active:scale-95 cursor-pointer"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                          filled
                            ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.45)]'
                            : 'text-gray-500 [html.light-theme_&]:text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <div className="text-xs font-extrabold text-amber-300 [html.light-theme_&]:text-amber-600">
                {activeRating} / 5 — {RATING_LABELS[activeRating]}
              </div>
            </div>

            {error && (
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/35 text-xs font-semibold text-red-300 [html.light-theme_&]:text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-700 block mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  placeholder="e.g. Asif Iqbal"
                  required
                  className="w-full py-2 px-3 rounded-xl bg-white/[0.06] [html.light-theme_&]:bg-slate-50 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 focus:outline-none focus:border-rose-500"
                />
              </div>

              {!order && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-700 block mb-1">
                      Game (Optional)
                    </label>
                    <select
                      value={selectedGameId}
                      onChange={e => setSelectedGameId(e.target.value)}
                      className="w-full py-2 px-3 rounded-xl bg-white/[0.06] [html.light-theme_&]:bg-slate-50 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 focus:outline-none focus:border-rose-500"
                    >
                      <option value="" className="bg-[#0b172a] text-white">All Store / General</option>
                      {games.map(g => (
                        <option key={g.id} value={g.id} className="bg-[#0b172a] text-white">{g.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-700 block mb-1">
                      Order ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={orderIdInput}
                      onChange={e => setOrderIdInput(e.target.value.toUpperCase())}
                      placeholder="SONIC-123456"
                      className="w-full py-2 px-3 rounded-xl bg-white/[0.06] [html.light-theme_&]:bg-slate-50 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 font-mono uppercase focus:outline-none focus:border-rose-500"
                    />
                  </div>
                </div>
              )}

              {/* Quick Tags */}
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TAGS.map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleAppendTag(tag)}
                    className="px-2.5 py-1 rounded-full bg-white/[0.06] [html.light-theme_&]:bg-slate-100 hover:bg-rose-500/20 border border-white/10 [html.light-theme_&]:border-slate-200 text-[10px] font-bold text-gray-300 [html.light-theme_&]:text-slate-700 transition-colors cursor-pointer"
                  >
                    + {tag}
                  </button>
                ))}
              </div>

              <div>
                <label className="text-xs font-bold text-gray-300 [html.light-theme_&]:text-slate-700 block mb-1">
                  Your Review (Optional)
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="লিখতে না চাইলে শুধু স্টার বা উপরের যেকোনো ট্যাগ সিলেক্ট করে Submit চাপুন..."
                  className="w-full py-2 px-3 rounded-xl bg-white/[0.06] [html.light-theme_&]:bg-slate-50 border border-white/15 [html.light-theme_&]:border-slate-300 text-xs text-white [html.light-theme_&]:text-slate-900 focus:outline-none focus:border-rose-500"
                />
              </div>

              <ImageUploader
                label="Upload Photo / Top-Up Proof (Optional)"
                value={reviewImage}
                onChange={setReviewImage}
                aspect="h-28"
                hint="Upload screenshot or photo (PNG, JPG, WEBP)"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button type="button" variant="ghost" size="md" onClick={onClose} className="flex-1">
                Later
              </Button>
              <Button type="submit" variant="primary" size="md" loading={submitting} className="flex-1">
                Submit Review
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import FloatingToast from '@/components/common/FloatingToast';
import { GameCard } from '@/components/features/games/game-card';
import { HeroSlider } from '@/components/features/home/hero-slider';
import { ReviewsSliderSection } from '@/components/features/home/ReviewsSliderSection';
import { CouponTicket } from '@/components/features/coupons/coupon-ticket';
import { Card } from '@/components/ui/card';
import { useSiteData } from '@/hooks/use-site-data';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';
import { SiteSettings, GameItem, CouponItem, TrustBadge, ReviewItem } from '@/lib/types';
import {
  Zap,
  ShieldCheck,
  Headphones,
  Users,
  ArrowRight,
  Tag,
  Search,
  X,
} from 'lucide-react';

interface HomeClientProps {
  initialData?: {
    settings: SiteSettings;
    trustBadges: TrustBadge[];
    games: GameItem[];
    coupons: CouponItem[];
    reviews?: ReviewItem[];
  };
}

export default function HomeClient({ initialData }: HomeClientProps) {
  const { settings, trustBadges, games, coupons } = useSiteData(initialData);
  const { toast, showToast, dismissToast } = useToast();
  const { locale, t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'gadgets' | 'topups'>('all');

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return games.filter(g => {
      const matchCat =
        activeCategory === 'all' ||
        (activeCategory === 'gadgets' && g.product_type === 'physical_gadget') ||
        (activeCategory === 'topups' && g.product_type !== 'physical_gadget');
      const matchSearch =
        !q ||
        g.name.toLowerCase().includes(q) ||
        (g.name_bn && g.name_bn.toLowerCase().includes(q)) ||
        (g.brand && g.brand.toLowerCase().includes(q)) ||
        (g.category_name && g.category_name.toLowerCase().includes(q)) ||
        g.slug.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [games, searchQuery, activeCategory]);

  const getTrustIcon = (iconName: string) => {
    switch ((iconName || '').toLowerCase()) {
      case 'shield':
        return <ShieldCheck className="w-4 h-4 text-[#E11D48]" />;
      case 'zap':
        return <Zap className="w-4 h-4 text-[#E11D48]" />;
      case 'headset':
        return <Headphones className="w-4 h-4 text-[#06B6D4]" />;
      case 'users':
        return <Users className="w-4 h-4 text-[#10B981]" />;
      default:
        return <ShieldCheck className="w-4 h-4 text-[#E11D48]" />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between w-full max-w-full">
      {/* Floating Pill Navbar */}
      <Navbar settings={settings} games={games} />

      <main className="flex-1 w-full space-y-8 sm:space-y-10 pb-12 max-w-full">
        {/* 1. LIVE NOTICE TICKER */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3.5 sm:pt-4">
          <div className="live-notice-capsule rounded-full overflow-hidden py-1.5 px-3 sm:px-4 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-[11px] sm:text-xs bg-blue-600/15 border border-blue-500/35 text-blue-700 [html.dark-theme_&]:text-sky-300 px-2.5 py-0.5 rounded-full flex-shrink-0 uppercase shadow-sm">
              <Zap className="w-3.5 h-3.5 text-blue-600 [html.dark-theme_&]:text-sky-400 animate-pulse" />
              <span>{t('liveNotice')}:</span>
            </div>
            <div className="overflow-hidden relative w-full text-xs font-bold text-slate-900 [html.dark-theme_&]:text-white tracking-wide min-w-0 flex-1">
              <div className="animate-marquee">
                <span className="mr-12">{settings.tickerText}</span>
                <span className="mr-12">{settings.tickerText}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 2. INTERACTIVE HERO SLIDER (Connected to CMS heroBanner + slides) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6">
          <HeroSlider
            slides={settings?.slides}
            heroBanner={settings?.heroBanner}
            heroTitle={settings?.heroTitle}
            heroSubtitle={settings?.heroSubtitle}
          />
        </section>

        {/* 3. LARGE PROMINENT SEARCH BAR */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="relative group">
            <Search className="w-5 h-5 text-[#E11D48] absolute left-4 sm:left-5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder={
                locale === 'bn'
                  ? 'গেমিং গ্যাজেট বা টপ-আপ খুঁজুন (যেমন: Mouse, Keyboard, PUBG UC)...'
                  : 'Search gaming gadgets & top-ups (e.g. Mouse, Keyboard, PUBG UC)...'
              }
              className="w-full py-3.5 sm:py-4 pl-12 sm:pl-14 pr-11 rounded-2xl bg-white border border-[#E2E8F0] focus:border-[#E11D48] text-sm sm:text-base font-medium text-[#0F172A] placeholder:text-[#64748B] shadow-sm focus:outline-none transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-[#F7F8FA] text-[#64748B] hover:bg-slate-200 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        {/* 4. HYBRID CATALOG: GAMING GADGETS & GAME TOP-UPS */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="flex flex-col items-center text-center space-y-2 pb-2">
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-[#0F172A]">
              {locale === 'bn' ? 'গেমিং গ্যাজেট ও টপ-আপ' : 'GAMING GEAR & TOP-UPS'}
            </h2>
            <div className="w-24 h-1 rounded-full bg-[#E11D48]" />
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {[
                { id: 'all', label: 'All Products' },
                { id: 'gadgets', label: 'Gaming Gadgets' },
                { id: 'topups', label: 'Game Top-Ups' },
              ].map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id as any)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    activeCategory === cat.id
                      ? 'bg-[#E11D48] text-white shadow-md shadow-[#E11D48]/25'
                      : 'bg-white border border-[#E2E8F0] text-[#1E293B] hover:border-[#E11D48]/40 hover:text-[#E11D48]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
              <Link
                href="/games"
                className="text-xs font-extrabold text-[#E11D48] hover:text-[#FF2D55] flex items-center gap-1 group transition-colors pl-2"
              >
                <span>View All ({games.length})</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          {filteredGames.length === 0 ? (
            <Card variant="glass" className="p-8 text-center text-sm text-slate-500">
              No games matched &ldquo;{searchQuery}&rdquo;.
            </Card>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {filteredGames.map(game => (
                <GameCard key={game.id} game={game} />
              ))}
            </div>
          )}
        </section>

        {/* 5. PERFORATED LIQUID GLASS VOUCHERS */}
        {coupons.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
            <div className="flex items-center justify-between border-b border-blue-100 [html.dark-theme_&]:border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="p-1.5 rounded-lg bg-blue-600/15 text-blue-600 [html.dark-theme_&]:text-sky-400">
                    <Tag className="w-4 h-4" />
                  </span>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 [html.dark-theme_&]:text-white tracking-wide">
                    {t('couponTitle')}
                  </h2>
                </div>
                <p className="text-xs text-slate-600 [html.dark-theme_&]:text-gray-300 mt-0.5">
                  {t('couponSubtitle')}
                </p>
              </div>
              <Link
                href="/coupons"
                className="text-xs font-extrabold text-blue-600 hover:text-blue-700 [html.dark-theme_&]:text-sky-400 flex items-center gap-1 group transition-colors"
              >
                <span>{t('viewOffers')}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {coupons.slice(0, 3).map(coupon => (
                <CouponTicket
                  key={coupon.id}
                  coupon={coupon}
                  onCopyNotice={code => showToast(t('couponApplied'), `${code} ${t('copiedBtn')}`, '🎟️')}
                />
              ))}
            </div>
          </section>
        )}

        {/* 6. CUSTOMER REVIEWS SLIDER (Placed BEFORE Trust Badges & Perks) */}
        <ReviewsSliderSection initialReviews={initialData?.reviews} />

        {/* 7. COMPACT TRUST BADGES & PERKS (4 small compact cards) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="border-b border-blue-100 [html.dark-theme_&]:border-white/10 pb-3">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 [html.dark-theme_&]:text-white tracking-wide">
              {t('whyChooseUs')}
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
            {trustBadges.map((badge, idx) => (
              <Card
                key={badge.id || idx}
                variant="glass"
                hoverable
                className="p-3 sm:p-3.5 flex flex-col justify-start gap-2 border-blue-100 [html.dark-theme_&]:border-white/15"
              >
                <div className="w-8 h-8 rounded-xl bg-blue-50 [html.dark-theme_&]:bg-white/[0.08] border border-blue-200/80 [html.dark-theme_&]:border-white/15 flex items-center justify-center flex-shrink-0">
                  {getTrustIcon(badge.icon)}
                </div>
                <div>
                  <h3 className="text-xs font-extrabold text-slate-900 [html.dark-theme_&]:text-white leading-snug line-clamp-1">
                    {badge.title}
                  </h3>
                  <p className="text-[11px] text-slate-600 [html.dark-theme_&]:text-gray-300 mt-0.5 leading-snug line-clamp-2">
                    {badge.sub}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* 8. BILINGUAL SEO & POPULAR SEARCH TERMS (BANGLADESH) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-2">
          <div className="p-4 rounded-2xl liquid-glass text-[11px] text-slate-600 [html.dark-theme_&]:text-gray-300 space-y-2">
            <h3 className="font-bold text-slate-900 [html.dark-theme_&]:text-white text-xs">
              Bangladesh Gamer Top-Up Services &amp; Verified Payment Channels
            </h3>
            <p className="leading-relaxed">
              Sonic&apos;s E-Shop is Bangladesh&apos;s trusted platform for automated in-game credits top-up. We provide instant delivery for eFootball 2026 Coins (Konami ID), PUBG Mobile Unknown Cash (Player UID Top-Up), and Roblox Robux with 100% account guarantee via bKash Personal &amp; Nagad Personal send-money.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1 text-[10px]">
              <span className="bg-blue-50 [html.dark-theme_&]:bg-white/5 text-blue-700 [html.dark-theme_&]:text-gray-300 px-2 py-0.5 rounded-md font-semibold">eFootball Coins bd</span>
              <span className="bg-blue-50 [html.dark-theme_&]:bg-white/5 text-blue-700 [html.dark-theme_&]:text-gray-300 px-2 py-0.5 rounded-md font-semibold">PUBG Mobile UC bKash</span>
              <span className="bg-blue-50 [html.dark-theme_&]:bg-white/5 text-blue-700 [html.dark-theme_&]:text-gray-300 px-2 py-0.5 rounded-md font-semibold">Roblox Robux Bangladesh</span>
              <span className="bg-blue-50 [html.dark-theme_&]:bg-white/5 text-blue-700 [html.dark-theme_&]:text-gray-300 px-2 py-0.5 rounded-md font-semibold">bKash Game Recharge</span>
              <span className="bg-blue-50 [html.dark-theme_&]:bg-white/5 text-blue-700 [html.dark-theme_&]:text-gray-300 px-2 py-0.5 rounded-md font-semibold">Nagad Gaming Store</span>
              <span className="bg-blue-50 [html.dark-theme_&]:bg-white/5 text-blue-700 [html.dark-theme_&]:text-gray-300 px-2 py-0.5 rounded-md font-semibold">ইফুটবল কয়েন বাংলাদেশ</span>
              <span className="bg-blue-50 [html.dark-theme_&]:bg-white/5 text-blue-700 [html.dark-theme_&]:text-gray-300 px-2 py-0.5 rounded-md font-semibold">পাবজি ইউসি টপ আপ</span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer shown ONLY on Home Page */}
      <Footer settings={settings} />

      {/* Dynamic Toast Notification */}
      <FloatingToast
        toast={toast}
        onClose={dismissToast}
      />
    </div>
  );
}

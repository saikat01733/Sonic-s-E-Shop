'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChevronLeft, ChevronRight, Zap, Flame, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/hooks/use-language';
import { GameItem } from '@/lib/types';

export interface SlideItem {
  id: string;
  gameId: string;
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  deliveryTime: string;
  image: string;
  color?: string;
}

const slides: SlideItem[] = [
  {
    id: 'slide-efootball',
    gameId: 'efootball',
    slug: 'efootball-coin',
    title: 'eFootball™ 2026 Coins',
    subtitle: 'Official Konami In-Game Coins with exclusive bonus packs & 100% guarantee.',
    badge: 'HOT TOP-UP',
    deliveryTime: '1-10 MINS',
    image: '/assets/efootball.jpg',
    color: '#0284c7',
  },
  {
    id: 'slide-pubg',
    gameId: 'pubg',
    slug: 'pubg-mobile-uc',
    title: 'PUBG Mobile Unknown Cash',
    subtitle: 'Instant direct Player ID (UID) delivery with Royal Pass & Lucky Spin UC packs.',
    badge: 'INSTANT DELIVERY',
    deliveryTime: '1-5 MINS',
    image: '/assets/pubg.jpg',
    color: '#0284c7',
  },
  {
    id: 'slide-roblox',
    gameId: 'roblox',
    slug: 'roblox-robux',
    title: 'Roblox Robux VIP Top-Up',
    subtitle: 'Safe in-game Robux delivery via username with zero account risk or password required.',
    badge: '100% SAFE',
    deliveryTime: '5-15 MINS',
    image: '/assets/roblox.jpg',
    color: '#06b6d4',
  },
];

interface HeroSliderProps {
  slides?: SlideItem[];
  games?: GameItem[];
  heroBanner?: string;
  heroTitle?: string;
  heroSubtitle?: string;
}

export function HeroSlider({ slides: propSlides, games = [], heroBanner, heroTitle, heroSubtitle }: HeroSliderProps = {}) {
  const baseSlides = propSlides && propSlides.length > 0 ? propSlides : slides;
  const trimmedBanner = (heroBanner || '').trim();
  const hasCustomBanner = Boolean(trimmedBanner && trimmedBanner !== '/banner.webp');
  const alreadyInSlides = baseSlides.some(s => s.image === trimmedBanner);

  const activeSlides: SlideItem[] =
    hasCustomBanner && !alreadyInSlides
      ? [
          {
            id: 'cms-hero-banner',
            gameId: baseSlides[0]?.gameId || 'efootball',
            slug: baseSlides[0]?.slug || 'efootball-coin',
            title: heroTitle?.trim() || "SONIC'S E-SHOP",
            subtitle: heroSubtitle?.trim() || 'Instant Automated Game Top-Up Store in Bangladesh',
            badge: 'FEATURED',
            deliveryTime: '1-10 MINS',
            image: trimmedBanner,
            color: '#2563eb',
          },
          ...baseSlides,
        ]
      : baseSlides;

  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    setCurrent(0);
  }, [trimmedBanner]);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setCurrent(prev => (prev + 1) % activeSlides.length);
    }, 5500);
    return () => clearInterval(interval);
  }, [isPaused, activeSlides.length]);

  const nextSlide = () => setCurrent(prev => (prev + 1) % activeSlides.length);
  const prevSlide = () => setCurrent(prev => (prev - 1 + activeSlides.length) % activeSlides.length);

  const activeSlide = activeSlides[current] || activeSlides[0];
  const matchedGame = games.find(
    g => g.id === activeSlide.gameId || g.slug === activeSlide.slug
  );
  const resolvedSlug = matchedGame?.slug || activeSlide.slug;
  const purchaseHref = resolvedSlug ? `/games/${resolvedSlug}` : '/games';

  return (
    <div
      className="relative w-full overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <Card variant="glass" className="dark-surface relative p-0 overflow-hidden border-cyan-500/25 shadow-2xl group rounded-2xl sm:rounded-3xl">
        {/* Adaptive Height Container: Sleek on mobile, wide aspect on desktop */}
        <div className="relative min-h-[260px] sm:min-h-[340px] md:min-h-0 md:aspect-[24/8] w-full overflow-hidden bg-black/60 flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSlide.id}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
            >
              <img
                src={activeSlide.image}
                alt={activeSlide.title}
                className="w-full h-full object-cover"
                onError={(e: any) => (e.target.src = '/banner.webp')}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/25 to-black/15" />
            </motion.div>
          </AnimatePresence>

          {/* Badges Top Left & Right */}
          <div className="absolute top-3 left-3 sm:top-6 sm:left-6 flex items-center gap-2 z-20">
            <div className="px-2.5 sm:px-3 py-1 rounded-full bg-black/65 backdrop-blur-md text-white text-white-force font-extrabold text-[10px] sm:text-xs flex items-center gap-1.5 shadow-lg border border-white/25">
              <Flame className="w-3.5 h-3.5 text-[#E11D48]" />
              <span className="text-white-force">{activeSlide.badge}</span>
            </div>
          </div>

          <div className="absolute top-3 right-3 sm:top-6 sm:right-6 z-20">
            <div className="px-2.5 sm:px-3 py-1 rounded-full bg-[#E11D48]/90 backdrop-blur-xl border border-rose-300/40 text-white text-white-force font-extrabold text-[10px] sm:text-xs flex items-center gap-1.5 shadow-lg">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span className="text-white-force">{activeSlide.deliveryTime}</span>
            </div>
          </div>

          {/* Centered Content with Fluid Typography */}
          <div className="relative z-20 text-center px-3 sm:px-8 max-w-3xl mx-auto space-y-2 py-10 sm:py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSlide.id + '-text'}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-1.5 sm:space-y-2"
              >
                <h1 style={{ color: '#ffffff' }} className="text-base sm:text-2xl md:text-4xl lg:text-5xl font-black tracking-wide text-white text-white-force uppercase drop-shadow-2xl font-display leading-snug [text-wrap:balance] hyphens-none px-2">
                  {activeSlide.title}
                </h1>
                <p style={{ color: '#f1f5f9' }} className="text-[11px] sm:text-xs md:text-sm text-white-force font-medium drop-shadow-lg max-w-xl mx-auto line-clamp-2 px-2">
                  {activeSlide.subtitle}
                </p>
                <div className="pt-1.5 sm:pt-2 flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
                  <Link href={purchaseHref}>
                    <Button variant="primary" size="sm" icon={<ArrowRight className="w-3 h-3" />}>
                      Purchase Now
                    </Button>
                  </Link>
                  <Link href="/games">
                    <Button variant="pill" size="sm">
                      All Products
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation Chevron Arrows */}
          <button
            onClick={prevSlide}
            className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 p-2 sm:p-2.5 rounded-full bg-white/90 hover:bg-white text-[#0F172A] border border-white/70 shadow-lg transition-all cursor-pointer z-30"
            aria-label="Previous Slide"
          >
            <ChevronLeft className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>
          <button
            onClick={nextSlide}
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-2 sm:p-2.5 rounded-full bg-white/90 hover:bg-white text-[#0F172A] border border-white/70 shadow-lg transition-all cursor-pointer z-30"
            aria-label="Next Slide"
          >
            <ChevronRight className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>

          {/* Slide Indicator Dots */}
          <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-2 z-30">
            {activeSlides.map((s, idx) => (
              <button
                key={s.id}
                onClick={() => setCurrent(idx)}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  current === idx
                    ? 'w-6 h-1.5 bg-cyan-400 shadow-md shadow-cyan-400/50'
                    : 'w-2 h-1.5 bg-white/30 hover:bg-white/50'
                }`}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}

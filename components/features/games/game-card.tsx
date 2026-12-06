'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { GameItem } from '@/lib/types';
import { Star } from 'lucide-react';
import { useLanguage } from '@/hooks/use-language';

interface GameCardProps {
  game: GameItem;
}

export function GameCard({ game }: GameCardProps) {
  const { locale } = useLanguage();

  const imageUrl = game.poster || (game as any).image || '/assets/efootball.jpg';
  const gameTitle = locale === 'bn' && game.name_bn ? game.name_bn : game.name;

  const { priceLabel, maxDiscountPct, allOutOfStock } = useMemo(() => {
    const pkgs = game.packages || [];
    const outOfStock = pkgs.length > 0 && pkgs.every(p => p.stock === false);

    const numericPrices = pkgs
      .map(p => (typeof p.price === 'number' && p.price > 0 ? p.price : null))
      .filter((p): p is number => p !== null);

    let label = game.delivery_time || 'Top-Up Now';
    if (numericPrices.length > 0) {
      const min = Math.min(...numericPrices);
      const max = Math.max(...numericPrices);
      label =
        min === max
          ? `৳${min.toLocaleString('en-US')}`
          : `৳${min.toLocaleString('en-US')} - ৳${max.toLocaleString('en-US')}`;
    }

    let bestPct = 0;
    for (const p of pkgs) {
      if (p.originalPrice && p.price && p.originalPrice > p.price) {
        const pct = Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
        if (pct > bestPct) bestPct = pct;
      }
    }

    return { priceLabel: label, maxDiscountPct: bestPct, allOutOfStock: outOfStock };
  }, [game.packages, game.delivery_time]);

  return (
    <Link
      href={`/games/${game.slug}`}
      className="group block w-full overflow-hidden rounded-2xl border border-slate-200/90 [html.dark-theme_&]:border-white/15 bg-white [html.dark-theme_&]:bg-[#0c162b] shadow-sm hover:shadow-xl hover:shadow-blue-600/15 hover:border-blue-500/70 transition-all duration-300 cursor-pointer flex flex-col justify-between"
    >
      {/* Top Square/Landscape Artwork Container */}
      <div className="relative aspect-square sm:aspect-[4/3] w-full overflow-hidden bg-slate-100 [html.dark-theme_&]:bg-slate-900">
        <img
          src={imageUrl}
          alt={game.name}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          onError={(e: any) => (e.target.src = '/banner.webp')}
        />

        {/* Top-Left Compact Badges (Blue Discount/Speed + Badge Tag) */}
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1 pointer-events-none z-10">
          {maxDiscountPct > 0 ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black text-white bg-blue-600 shadow-md">
              -{maxDiscountPct}%
            </span>
          ) : game.delivery_time ? (
            <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black text-white bg-blue-600 shadow-md">
              {game.delivery_time}
            </span>
          ) : null}

          {game.badge && (
            <span
              className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase text-white shadow-md"
              style={{
                backgroundColor: game.badge_color || '#dc2626',
              }}
            >
              {game.badge}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Clean Centered Product Info */}
      <div className="p-2.5 sm:p-3.5 text-center space-y-1 flex-1 flex flex-col justify-center bg-white [html.dark-theme_&]:bg-[#0c162b]">
        <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 [html.dark-theme_&]:text-white group-hover:text-blue-600 [html.dark-theme_&]:group-hover:text-sky-400 transition-colors line-clamp-1">
          {gameTitle}
        </h3>

        {allOutOfStock && (
          <div className="text-[10px] font-bold text-red-500">Out of stock</div>
        )}

        {/* Star Rating Row */}
        <div className="flex items-center justify-center gap-0.5 pt-0.5">
          {[1, 2, 3, 4, 5].map(star => (
            <Star
              key={star}
              className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${
                allOutOfStock
                  ? 'text-slate-300 [html.dark-theme_&]:text-slate-600'
                  : 'fill-amber-400 text-amber-400'
              }`}
            />
          ))}
        </div>

        {/* Blue Price Range */}
        <div className="text-[11px] sm:text-sm font-black text-blue-600 [html.dark-theme_&]:text-sky-400 pt-0.5">
          {priceLabel}
        </div>
      </div>
    </Link>
  );
}

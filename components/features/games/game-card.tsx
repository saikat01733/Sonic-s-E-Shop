'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { GameItem } from '@/lib/types';
import { Star, ShoppingBag, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/hooks/use-language';
import { useCart } from '@/hooks/use-cart';

interface GameCardProps {
  game: GameItem;
}

export function GameCard({ game }: GameCardProps) {
  const { locale } = useLanguage();
  const { addItem } = useCart();

  const isGadget = game.product_type === 'physical_gadget';
  const imageUrl = game.poster || (game as any).image || '/assets/efootball.jpg';
  const secondaryImage = game.gallery && game.gallery.length > 0 ? game.gallery[0] : null;
  const gameTitle = locale === 'bn' && game.name_bn ? game.name_bn : game.name;

  const { priceLabel, maxDiscountPct, allOutOfStock, firstAvailablePkg } = useMemo(() => {
    const pkgs = game.packages || [];
    const outOfStock = pkgs.length > 0 && pkgs.every(p => p.stock === false);
    const firstAvail = pkgs.find(p => p.stock !== false && typeof p.price === 'number' && p.price > 0) || pkgs[0];

    const numericPrices = pkgs
      .map(p => (typeof p.price === 'number' && p.price > 0 ? p.price : null))
      .filter((p): p is number => p !== null);

    let label = game.delivery_time || 'View Details';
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

    return { priceLabel: label, maxDiscountPct: bestPct, allOutOfStock: outOfStock, firstAvailablePkg: firstAvail };
  }, [game.packages, game.delivery_time]);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!firstAvailablePkg || !firstAvailablePkg.price || allOutOfStock) return;
    addItem({
      gameId: game.id,
      slug: game.slug,
      gameName: game.name,
      productType: isGadget ? 'physical' : 'digital',
      packageId: firstAvailablePkg.id,
      packageName: firstAvailablePkg.name,
      price: Number(firstAvailablePkg.price),
      image: imageUrl,
    });
  };

  return (
    <Link
      href={`/games/${game.slug}`}
      className="group liquid-glass-card rounded-2xl overflow-hidden cursor-pointer flex flex-col justify-between bg-white border border-[#E2E8F0]"
    >
      {/* Solid Surface Product Image Container */}
      <div className="relative aspect-square sm:aspect-[4/3] w-full overflow-hidden bg-[#F7F8FA]">
        <img
          src={imageUrl}
          alt={game.name}
          className={`w-full h-full object-cover transition-all duration-500 ease-out group-hover:scale-105 ${
            secondaryImage ? 'group-hover:opacity-0' : ''
          }`}
          onError={(e: any) => (e.target.src = '/banner.webp')}
        />
        {secondaryImage && (
          <img
            src={secondaryImage}
            alt={`${game.name} alternate view`}
            className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500 ease-out"
          />
        )}

        {/* Top-Left Deep Red / Neutral Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1 pointer-events-none z-10">
          {maxDiscountPct > 0 ? (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black text-white bg-[#E11D48] shadow-sm">
              -{maxDiscountPct}%
            </span>
          ) : game.delivery_time ? (
            <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold text-[#0F172A] bg-white/90 border border-[#E2E8F0] shadow-xs">
              {game.delivery_time}
            </span>
          ) : null}

          {game.badge && (
            <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white bg-[#0F172A] shadow-xs">
              {game.badge}
            </span>
          )}
        </div>

        {(game.brand || isGadget) && (
          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider text-[#0F172A] bg-white/90 border border-[#E2E8F0] z-10">
            {game.brand || 'GADGET'}
          </span>
        )}
      </div>

      {/* Bottom Solid Pure White Details */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between space-y-2 bg-white">
        <div className="text-center space-y-1">
          <h3 className="text-xs sm:text-sm font-extrabold text-[#0F172A] group-hover:text-[#E11D48] transition-colors line-clamp-1">
            {gameTitle}
          </h3>

          {allOutOfStock ? (
            <div className="text-[10px] font-bold text-[#E11D48]">Out of stock</div>
          ) : isGadget && game.warranty ? (
            <div className="inline-flex items-center gap-1 text-[10px] text-[#10B981] font-semibold">
              <ShieldCheck className="w-3 h-3" />
              <span className="truncate max-w-[140px]">{game.warranty}</span>
            </div>
          ) : null}

          {/* Real Per-Product Star Rating Row */}
          {(() => {
            const avg = Number(game.ratingAvg || 0);
            const count = Number(game.ratingCount || 0);
            const filledStars = count > 0 ? Math.round(avg) : 0;
            return (
              <div className="flex items-center justify-center gap-1 pt-0.5">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star
                      key={star}
                      className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${
                        star <= filledStars ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                {count > 0 && (
                  <span className="text-[10px] font-bold text-[#475569]">
                    {avg.toFixed(1)} ({count})
                  </span>
                )}
              </div>
            );
          })()}

          <div className="text-xs sm:text-sm font-black text-[#E11D48] pt-0.5">
            {priceLabel}
          </div>
        </div>

        {isGadget && !allOutOfStock && firstAvailablePkg?.price && (
          <button
            type="button"
            onClick={handleQuickAdd}
            className="w-full py-2 px-3 rounded-xl bg-[#0F172A] hover:bg-[#E11D48] text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer active:scale-95"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Add to Bag</span>
          </button>
        )}
      </div>
    </Link>
  );
}

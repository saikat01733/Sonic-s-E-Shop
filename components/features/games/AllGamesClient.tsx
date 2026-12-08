'use client';

import React, { useState } from 'react';
import Navbar from '@/components/common/Navbar';
import { GameCard } from '@/components/features/games/game-card';
import { Card } from '@/components/ui/card';
import { useSiteData } from '@/hooks/use-site-data';
import { useLanguage } from '@/hooks/use-language';
import { GameItem, SiteSettings } from '@/lib/types';
import { Search, Gamepad2 } from 'lucide-react';

interface AllGamesClientProps {
  initialData?: {
    games: GameItem[];
    settings: SiteSettings;
  };
}

export default function AllGamesClient({ initialData }: AllGamesClientProps) {
  const { games, settings } = useSiteData(initialData);
  const { t } = useLanguage();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const typeParam = new URLSearchParams(window.location.search).get('type');
    if (typeParam === 'gadgets' || typeParam === 'topups') {
      setCategory(typeParam);
    }
  }, []);

  const categories = [
    { id: 'all', name: t('allCategories') },
    { id: 'gadgets', name: 'Gaming Gadgets' },
    { id: 'topups', name: 'Game Top-Ups' },
    { id: 'efootball', name: 'eFootball™' },
    { id: 'pubg', name: 'PUBG Mobile' },
    { id: 'roblox', name: 'Roblox' },
  ];

  const filteredGames = games.filter(g => {
    const matchCat =
      category === 'all' ||
      (category === 'gadgets' && g.product_type === 'physical_gadget') ||
      (category === 'topups' && g.product_type !== 'physical_gadget') ||
      g.category === category ||
      g.id === category;
    const matchSearch =
      !search ||
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      (g.name_bn && g.name_bn.toLowerCase().includes(search.toLowerCase())) ||
      g.category_name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <Navbar settings={settings} games={games} />

      <main className="flex-1 max-w-6xl mx-auto px-3 sm:px-6 mt-5 sm:mt-8 w-full pb-24 md:pb-12">
        {/* Page Header */}
        <Card variant="glass" className="p-6 sm:p-8 mb-8 relative overflow-hidden bg-white border-[#E2E8F0]">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-[#E11D48] font-bold text-xs mb-3">
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>{t('navGames')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-wide">
              {t('allCategories')}
            </h1>
            <p className="text-xs sm:text-sm text-[#334155] mt-2 leading-relaxed font-medium">
              Select your favorite game or gaming gadget, choose the desired option, and order securely.
            </p>
          </div>

          {/* Search & Category Filter Controls */}
          <div className="mt-6 pt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1">
              {categories.map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    category === cat.id
                      ? 'bg-[#E11D48] text-white shadow-md shadow-rose-500/20'
                      : 'bg-slate-100 border border-[#E2E8F0] text-[#1E293B] hover:bg-slate-200 hover:text-[#0F172A]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 text-[#E11D48] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full pl-11 pr-4 py-2.5 sm:py-3 rounded-2xl bg-white border border-[#E2E8F0] text-xs sm:text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:border-[#E11D48] shadow-sm"
              />
            </div>
          </div>
        </Card>

        {filteredGames.length === 0 ? (
          <div className="py-20 text-center text-[#334155] font-semibold text-sm">
            {t('noResults')}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 pb-12">
            {filteredGames.map(game => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

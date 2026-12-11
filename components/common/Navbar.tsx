'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Search,
  Zap,
  Package,
  Gamepad2,
  Tag,
  User,
  Home,
  Globe,
  ChevronDown,
  LogOut,
  Crown,
  LayoutDashboard,
  ShoppingBag
} from 'lucide-react';
import { GameItem, SiteSettings } from '@/lib/types';
import { useLanguage } from '@/hooks/use-language';
import { useAuth } from '@/hooks/use-auth';
import { useCart } from '@/hooks/use-cart';
import SearchModal from '@/components/common/SearchModal';

interface NavbarProps {
  settings?: SiteSettings;
  games?: GameItem[];
}

export default function Navbar({ settings, games = [] }: NavbarProps) {
  const pathname = usePathname();
  const { locale, toggleLocale, t } = useLanguage();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalCount, openCart } = useCart();

  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.className = 'light-theme';
    try {
      localStorage.removeItem('sonic_theme');
    } catch {
      // ignore
    }

    const handleOpenSearch = () => setIsSearchModalOpen(true);
    window.addEventListener('sonic:open-search', handleOpenSearch);

    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('sonic:open-search', handleOpenSearch);
    };
  }, []);

  const navLinks = [
    { href: '/', label: t('navHome'), icon: Home },
    { href: '/games?type=topups', label: locale === 'bn' ? 'টপ-আপ' : 'Top-Up', icon: Zap },
    { href: '/games?type=gadgets', label: locale === 'bn' ? 'গ্যাজেট' : 'Gadgets', icon: Gamepad2 },
    { href: '/coupons', label: locale === 'bn' ? 'অফার' : 'Offers', icon: Tag },
    { href: '/orders', label: locale === 'bn' ? 'ট্র্যাক অর্ডার' : 'Track Order', icon: Package },
  ];

  return (
    <>
      <header className="sticky top-0 z-[100] w-full pt-2 pb-2 px-2 sm:px-4 md:px-6 glass-nav transition-all">
        <div className="w-full max-w-6xl mx-auto liquid-glass-pill py-1.5 sm:py-2 px-2.5 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2.5 flex-nowrap min-h-[44px]">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-1.5 sm:gap-2 group flex-shrink-0 min-w-0">
            <img
              key={settings?.logo || '/logo.png'}
              src={settings?.logo || '/logo.png'}
              alt={settings?.siteName || t('siteName')}
              className="h-8 sm:h-9 md:h-10 w-auto max-w-[170px] sm:max-w-[210px] md:max-w-[240px] object-contain flex-shrink-0"
              onError={(e: any) => {
                e.target.style.display = 'none';
                if (e.target.nextElementSibling) e.target.nextElementSibling.classList.remove('hidden');
              }}
            />
            <div className="hidden w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#E11D48] flex items-center justify-center text-white font-black text-xs sm:text-sm shadow-md group-hover:scale-105 transition-transform flex-shrink-0">
              ⚡
            </div>
            <span className="font-extrabold tracking-tight text-xs sm:text-sm text-[#0F172A] whitespace-nowrap flex-shrink-0 hidden xl:inline">
              {settings?.siteName || t('siteName')}
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 whitespace-nowrap flex-shrink-0">
            {navLinks.map(link => {
              const baseHref = link.href.split('?')[0];
              const isActive = link.href === '/' ? pathname === '/' : pathname === baseHref && !link.href.includes('?');
              const Icon = link.icon;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-full text-[11px] xl:text-xs font-bold transition-all whitespace-nowrap flex-shrink-0 ${
                    isActive
                      ? 'bg-[#E11D48] text-white shadow-md shadow-[#E11D48]/25'
                      : 'text-[#1E293B] hover:text-[#E11D48] hover:bg-slate-100/80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Action Controls: Search + Bag + Language + Auth */}
          <div className="flex items-center gap-1.5 whitespace-nowrap flex-shrink-0">
            <button
              onClick={() => setIsSearchModalOpen(true)}
              className="flex items-center justify-center gap-1.5 w-8 h-8 sm:w-9 sm:h-9 2xl:w-auto 2xl:h-auto 2xl:px-3 2xl:py-1.5 rounded-full bg-[#F7F8FA] hover:bg-slate-100 border border-[#E2E8F0] text-[#0F172A] transition-all cursor-pointer flex-shrink-0"
              title="Search Products (⌘K / Ctrl+K)"
              aria-label="Open Search Modal"
            >
              <Search className="w-4 h-4 text-[#E11D48] flex-shrink-0" />
              <span className="hidden 2xl:inline text-[11px] font-semibold text-[#64748B]">
                {locale === 'bn' ? 'খুঁজুন...' : 'Search...'}
              </span>
            </button>

            <button
              type="button"
              onClick={openCart}
              className="relative flex items-center justify-center p-1.5 sm:p-2 rounded-full bg-[#F7F8FA] hover:bg-slate-100 border border-[#E2E8F0] text-[#0F172A] transition-all cursor-pointer flex-shrink-0"
              title="Shopping Bag"
              aria-label="Open Shopping Bag"
            >
              <ShoppingBag className="w-4 h-4 flex-shrink-0" />
              {totalCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#E11D48] text-white text-[9px] font-black flex items-center justify-center shadow">
                  {totalCount}
                </span>
              )}
            </button>

            <button
              onClick={toggleLocale}
              className="hidden sm:flex items-center gap-0.5 px-2 py-1 rounded-full bg-[#F7F8FA] hover:bg-slate-100 border border-[#E2E8F0] text-[#0F172A] text-[9px] sm:text-[11px] font-extrabold transition-all cursor-pointer flex-shrink-0"
              title="Switch Language / ভাষা পরিবর্তন"
            >
              <Globe className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#E11D48] flex-shrink-0" />
              <span className={locale === 'en' ? 'text-[#E11D48] font-black' : 'text-[#64748B]'}>EN</span>
              <span className="text-slate-300 text-[8px] sm:text-[10px]">|</span>
              <span className={locale === 'bn' ? 'text-[#E11D48] font-black' : 'text-[#64748B]'}>বাং</span>
            </button>

            {!isAuthenticated ? (
              <Link
                href="/login"
                className="flex items-center gap-1 sm:gap-1.5 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#E11D48] hover:bg-[#FF2D55] text-white text-[10px] sm:text-xs font-black transition-all cursor-pointer shadow-md shadow-[#E11D48]/25 flex-shrink-0"
                title="Login / লগইন"
              >
                <User className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>{locale === 'bn' ? 'লগইন' : 'Login'}</span>
              </Link>
            ) : (
              <div ref={userMenuRef} className="relative flex-shrink-0 flex items-center">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className={`flex items-center gap-1 sm:gap-1.5 py-1 px-2 sm:px-2.5 rounded-full border transition-all cursor-pointer flex-shrink-0 ${
                    isAdmin
                      ? 'bg-rose-600/20 border-rose-500/50 text-rose-400 [html.light-theme_&]:text-rose-600 shadow-md shadow-rose-900/20'
                      : 'bg-white/[0.08] [html.light-theme_&]:bg-black/[0.05] border-white/15 [html.light-theme_&]:border-black/10 text-white [html.light-theme_&]:text-slate-900'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-rose-600 flex items-center justify-center text-[10px] font-black text-white flex-shrink-0 overflow-hidden">
                    {user?.avatar ? (
                      <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                    ) : isAdmin ? (
                      <Crown className="w-3 h-3 text-white" />
                    ) : (
                      user?.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="text-[11px] font-extrabold hidden sm:inline-block max-w-[70px] truncate">
                    {isAdmin ? 'Admin' : user?.name}
                  </span>
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </button>

                {/* Dynamic RBAC Dropdown Menu - Solid frosted glass surface with elevated z-index */}
                {isUserMenuOpen && (
                  <div
                    className="!absolute top-full right-0 mt-2.5 w-64 rounded-2xl bg-[#0a101f]/95 [html.light-theme_&]:bg-white/95 border border-white/20 [html.light-theme_&]:border-slate-200 p-2 shadow-[0_24px_60px_rgba(0,0,0,0.85)] [html.light-theme_&]:shadow-2xl z-[110] text-xs space-y-1 backdrop-blur-2xl animate-fadeIn"
                    style={{ position: 'absolute' }}
                  >
                    {/* User Profile Header */}
                    <div className="p-2.5 border-b border-white/10 [html.light-theme_&]:border-slate-200 mb-1 flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-rose-600 flex items-center justify-center text-xs font-black text-white flex-shrink-0 overflow-hidden border border-white/20">
                        {user?.avatar ? (
                          <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                        ) : isAdmin ? (
                          <Crown className="w-4 h-4 text-white" />
                        ) : (
                          user?.name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-bold text-white [html.light-theme_&]:text-slate-900 truncate min-w-0 flex-1">
                            {user?.name}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full font-extrabold uppercase text-[9px] flex-shrink-0 ${
                              isAdmin ? 'bg-rose-600/20 text-rose-400 [html.light-theme_&]:text-rose-600 border border-rose-500/30' : 'bg-white/10 text-white [html.light-theme_&]:text-slate-800'
                            }`}
                          >
                            {user?.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-400 [html.light-theme_&]:text-slate-500 truncate mt-0.5">
                          {user?.email || user?.phone}
                        </div>
                      </div>
                    </div>

                    {isAdmin ? (
                      <>
                        <Link
                          href="/admin"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 p-2 rounded-xl hover:bg-white/10 [html.light-theme_&]:hover:bg-black/5 text-white [html.light-theme_&]:text-slate-900 font-bold transition-colors"
                        >
                          <LayoutDashboard className="w-4 h-4 text-rose-400 [html.light-theme_&]:text-rose-600" />
                          <span>Admin Control Center</span>
                        </Link>
                        <Link
                          href="/admin?tab=games"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 p-2 rounded-xl hover:bg-white/10 [html.light-theme_&]:hover:bg-black/5 text-gray-300 [html.light-theme_&]:text-slate-700 hover:text-white [html.light-theme_&]:hover:text-black transition-colors"
                        >
                          <Gamepad2 className="w-4 h-4 text-rose-400 [html.light-theme_&]:text-rose-600" />
                          <span>Manage Games & Packages</span>
                        </Link>
                        <Link
                          href="/admin?tab=orders"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 p-2 rounded-xl hover:bg-white/10 [html.light-theme_&]:hover:bg-black/5 text-gray-300 [html.light-theme_&]:text-slate-700 hover:text-white [html.light-theme_&]:hover:text-black transition-colors"
                        >
                          <Package className="w-4 h-4 text-emerald-400" />
                          <span>Manage Live Orders</span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          href="/orders"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2 p-2 rounded-xl hover:bg-white/10 [html.light-theme_&]:hover:bg-black/5 text-white [html.light-theme_&]:text-slate-900 font-bold transition-colors"
                        >
                          <Package className="w-4 h-4 text-rose-400 [html.light-theme_&]:text-rose-600" />
                          <span>My Orders & Invoices</span>
                        </Link>
                      </>
                    )}

                    <Link
                      href="/account"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 p-2 rounded-xl hover:bg-white/10 [html.light-theme_&]:hover:bg-black/5 text-gray-300 [html.light-theme_&]:text-slate-700 hover:text-white [html.light-theme_&]:hover:text-black transition-colors font-semibold"
                    >
                      <User className="w-4 h-4 text-cyan-400" />
                      <span>Edit Profile &amp; Photo</span>
                    </Link>

                    <div className="border-t border-white/10 [html.light-theme_&]:border-black/10 pt-1 mt-1">
                      <button
                        onClick={() => {
                          logout();
                          setIsUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-red-500/20 text-red-400 font-bold transition-colors text-left cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Apple Spotlight Search Modal */}
      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        games={games}
      />
    </>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Gamepad2, Tag, Search, Package } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';

export default function BottomDock() {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuth();

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile Navigation Dock"
      className="fixed bottom-3 inset-x-0 z-40 flex justify-center px-3 pointer-events-none md:hidden"
    >
      <div className="pointer-events-auto liquid-glass-dock px-3 py-1.5 flex items-center justify-center gap-2 sm:gap-3 rounded-full shadow-2xl">
        {/* 1. Home */}
        <Link
          href="/"
          aria-label="Home"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
            pathname === '/'
              ? 'bg-white text-[#0F172A] shadow-md scale-105'
              : 'text-white-force opacity-85 hover:opacity-100 hover:bg-white/10 active:scale-95'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="sr-only">Home</span>
        </Link>

        {/* 2. All Games */}
        <Link
          href="/games"
          aria-label="Games"
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
            pathname?.startsWith('/games')
              ? 'bg-white text-[#0F172A] shadow-md scale-105'
              : 'text-white-force opacity-85 hover:opacity-100 hover:bg-white/10 active:scale-95'
          }`}
        >
          <Gamepad2 className="w-5 h-5" />
          <span className="sr-only">Games</span>
        </Link>

        {/* 3. Offers & Coupons */}
        <Link
          href="/coupons"
          aria-label="Offers & Coupons"
          className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
            pathname?.startsWith('/coupons')
              ? 'bg-white text-[#0F172A] shadow-md scale-105'
              : 'text-white-force opacity-85 hover:opacity-100 hover:bg-white/10 active:scale-95'
          }`}
        >
          <Tag className="w-5 h-5" />
          <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-rose-500" />
          <span className="sr-only">Offers &amp; Coupons</span>
        </Link>

        {/* 4. Search Trigger */}
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('sonic:open-search'))}
          aria-label="Search Games"
          className="w-10 h-10 rounded-full flex items-center justify-center text-white-force opacity-85 hover:opacity-100 hover:bg-white/10 active:scale-95 transition-all duration-200 cursor-pointer"
        >
          <Search className="w-5 h-5" />
          <span className="sr-only">Search</span>
        </button>

        {/* 5. Orders / User Avatar */}
        <Link
          href="/orders"
          aria-label="My Orders"
          className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
            pathname?.startsWith('/orders') || pathname?.startsWith('/account')
              ? 'ring-2 ring-white bg-[#E11D48] text-white-force shadow-md scale-105'
              : 'text-white-force opacity-85 hover:opacity-100 hover:bg-white/10 active:scale-95'
          }`}
        >
          {isAuthenticated && user?.avatar ? (
            <img
              src={user.avatar}
              alt={user.name || 'Account'}
              className="w-7 h-7 rounded-full object-cover border border-white/30"
            />
          ) : (
            <Package className="w-5 h-5" />
          )}
          <span className="absolute bottom-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400 border border-[#0f172a]" />
          <span className="sr-only">Orders</span>
        </Link>
      </div>
    </nav>
  );
}

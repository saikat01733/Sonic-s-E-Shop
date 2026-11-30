'use client';

import React from 'react';
import Link from 'next/link';
import { SiteSettings } from '@/lib/types';
import { useLanguage } from '@/hooks/use-language';
import { WhatsAppIcon, WHATSAPP_NUMBER_DISPLAY, WHATSAPP_URL } from '@/components/common/WhatsAppFloat';

interface FooterProps {
  settings?: SiteSettings;
}

export default function Footer({ settings }: FooterProps) {
  const { t } = useLanguage();

  return (
    <footer className="mt-auto border-t border-white/10 [html.light-theme_&]:border-black/10 liquid-glass rounded-t-3xl pt-10 pb-24 sm:pb-12 text-xs text-gray-300 [html.light-theme_&]:text-slate-600">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Col 1: Brand Info */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <img
                src={settings?.logo || '/logo.png'}
                alt={settings?.siteName || t('siteName')}
                className="h-7 w-auto max-w-[140px] object-contain"
                onError={(e: any) => {
                  e.target.style.display = 'none';
                  if (e.target.nextElementSibling) e.target.nextElementSibling.classList.remove('hidden');
                }}
              />
              <div className="hidden w-7 h-7 rounded-full bg-rose-600 flex items-center justify-center text-white font-black text-xs shadow-md">
                ⚡
              </div>
              <span className="font-extrabold text-sm text-white [html.light-theme_&]:text-slate-900">
                {settings?.siteName || t('siteName')}
              </span>
            </div>
            <p className="text-[11px] text-gray-300 [html.light-theme_&]:text-slate-600 leading-relaxed">
              {t('tagline')}. Official eFootball Coins, PUBG Mobile UC, and Roblox Robux instant top-up in Bangladesh.
            </p>
          </div>

          {/* Col 2: Quick Links */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-white [html.light-theme_&]:text-slate-900 uppercase tracking-wider">{t('quickLinks')}</h4>
            <ul className="space-y-1.5 text-xs">
              <li><Link href="/" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navHome')}</Link></li>
              <li><Link href="/games" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navGames')}</Link></li>
              <li><Link href="/coupons" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navCoupons')}</Link></li>
              <li><Link href="/orders" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navOrders')}</Link></li>
              <li><Link href="/reviews" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navReviews')}</Link></li>
            </ul>
          </div>

          {/* Col 3: Popular Top-Ups */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-white [html.light-theme_&]:text-slate-900 uppercase tracking-wider">{t('popularTopups')}</h4>
            <ul className="space-y-1.5 text-xs">
              <li><Link href="/games/efootball-coin" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">eFootball™ Coins Top-Up</Link></li>
              <li><Link href="/games/pubg-mobile-uc" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">PUBG Mobile UC Top-Up</Link></li>
              <li><Link href="/games/roblox-robux" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">Roblox Robux Top-Up</Link></li>
              <li><Link href="/orders" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navOrders')}</Link></li>
              <li><Link href="/reviews" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navReviews')}</Link></li>
            </ul>
          </div>

          {/* Col 4: 24/7 Helpline & Payments */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold text-white [html.light-theme_&]:text-slate-900 uppercase tracking-wider">{t('customerSupport')}</h4>
            <a
              href={settings?.whatsappUrl || WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366]/45 text-emerald-300 [html.light-theme_&]:text-emerald-700 text-xs font-bold transition-all"
            >
              <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
              <span>WhatsApp: {WHATSAPP_NUMBER_DISPLAY}</span>
            </a>
            <div className="pt-1 text-[11px] text-gray-300 [html.light-theme_&]:text-slate-600">
              {t('paymentPartners')}
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-white/10 [html.light-theme_&]:border-black/10 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-[11px] text-gray-400 [html.light-theme_&]:text-slate-500">
          <div>
            © 2026 {settings?.siteName || t('siteName')}. {t('allRightsReserved')}
          </div>
          <div className="inline-flex items-center gap-1.5 text-gray-300 [html.light-theme_&]:text-slate-600">
            <span>Developed by</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-rose-600/20 to-cyan-500/20 border border-rose-500/35 [html.light-theme_&]:border-rose-400/40 font-black tracking-wider shadow-sm">
              <span className="text-rose-400 [html.light-theme_&]:text-rose-600">⚡</span>
              <span className="bg-gradient-to-r from-rose-400 via-pink-300 to-cyan-300 [html.light-theme_&]:from-rose-600 [html.light-theme_&]:via-pink-600 [html.light-theme_&]:to-cyan-600 bg-clip-text text-transparent">
                ASIF IQBAL
              </span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import {
  Send,
  MessageCircle,
  Music2,
  Phone,
  ExternalLink,
} from 'lucide-react';
import { SiteSettings } from '@/lib/types';
import { useLanguage } from '@/hooks/use-language';
import { normalizeExternalUrl } from '@/lib/utils';
import { WhatsAppIcon, WHATSAPP_NUMBER_DISPLAY, WHATSAPP_URL } from '@/components/common/WhatsAppFloat';

function FacebookIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.56c0-.93.26-1.56 1.59-1.56h1.7V4.14c-.29-.04-1.3-.14-2.48-.14-2.45 0-4.13 1.5-4.13 4.24v2.36H7.4v3.2h2.78V22h3.32Z" />
    </svg>
  );
}

function YouTubeIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M23.5 6.2a3.01 3.01 0 0 0-2.12-2.13C19.5 3.56 12 3.56 12 3.56s-7.5 0-9.38.51A3.01 3.01 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3.01 3.01 0 0 0 2.12 2.13c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.01 3.01 0 0 0 2.12-2.13A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.27 3.6-6.27 3.6Z" />
    </svg>
  );
}

function InstagramIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

interface FooterProps {
  settings?: SiteSettings;
}

export default function Footer({ settings }: FooterProps) {
  const { t } = useLanguage();

  const displayPhone = settings?.supportPhone?.trim() || WHATSAPP_NUMBER_DISPLAY;
  const whatsappHref = normalizeExternalUrl(settings?.whatsappUrl) || WHATSAPP_URL;
  const phoneDigits = displayPhone.replace(/[^\d+]/g, '');

  const socialChannels = [
    {
      key: 'facebook',
      label: 'Facebook',
      href: normalizeExternalUrl(settings?.facebookUrl),
      icon: FacebookIcon,
      className: 'bg-[#1877F2]/15 hover:bg-[#1877F2]/25 border-[#1877F2]/40 text-blue-300 [html.light-theme_&]:text-blue-700',
    },
    {
      key: 'youtube',
      label: 'YouTube',
      href: normalizeExternalUrl(settings?.youtubeUrl),
      icon: YouTubeIcon,
      className: 'bg-red-500/15 hover:bg-red-500/25 border-red-500/40 text-red-300 [html.light-theme_&]:text-red-700',
    },
    {
      key: 'telegram',
      label: 'Telegram',
      href: normalizeExternalUrl(settings?.telegramUrl),
      icon: Send,
      className: 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-500/40 text-sky-300 [html.light-theme_&]:text-sky-700',
    },
    {
      key: 'instagram',
      label: 'Instagram',
      href: normalizeExternalUrl(settings?.instagramUrl),
      icon: InstagramIcon,
      className: 'bg-pink-500/15 hover:bg-pink-500/25 border-pink-500/40 text-pink-300 [html.light-theme_&]:text-pink-700',
    },
    {
      key: 'tiktok',
      label: 'TikTok',
      href: normalizeExternalUrl(settings?.tiktokUrl),
      icon: Music2,
      className: 'bg-white/10 hover:bg-white/20 border-white/25 text-white [html.light-theme_&]:text-slate-800 [html.light-theme_&]:border-slate-300',
    },
    {
      key: 'discord',
      label: 'Discord',
      href: normalizeExternalUrl(settings?.discordUrl),
      icon: MessageCircle,
      className: 'bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-500/40 text-indigo-300 [html.light-theme_&]:text-indigo-700',
    },
  ].filter(item => Boolean(item.href));

  const customLinks = (settings?.footerCustomLinks || [])
    .map(link => ({
      ...link,
      resolvedUrl: normalizeExternalUrl(link.url),
    }))
    .filter(link => link.label?.trim() && link.resolvedUrl);

  return (
    <footer className="mt-auto border-t border-white/10 [html.light-theme_&]:border-black/10 liquid-glass rounded-t-3xl pt-10 pb-24 sm:pb-12 text-xs text-gray-300 [html.light-theme_&]:text-slate-600">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Col 1: Brand Info & Social Links */}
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
              {settings?.footerDescription?.trim() ||
                `${t('tagline')}. Official eFootball Coins, PUBG Mobile UC, and Roblox Robux instant top-up in Bangladesh.`}
            </p>

            {socialChannels.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {socialChannels.map(channel => {
                  const Icon = channel.icon;
                  return (
                    <a
                      key={channel.key}
                      href={channel.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all ${channel.className}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{channel.label}</span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Col 2: Quick Links + Custom CMS Footer Links */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-white [html.light-theme_&]:text-slate-900 uppercase tracking-wider">{t('quickLinks')}</h4>
            <ul className="space-y-1.5 text-xs">
              <li><Link href="/" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navHome')}</Link></li>
              <li><Link href="/games" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navGames')}</Link></li>
              <li><Link href="/coupons" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navCoupons')}</Link></li>
              <li><Link href="/orders" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navOrders')}</Link></li>
              <li><Link href="/reviews" className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">{t('navReviews')}</Link></li>
              {customLinks.map(link => {
                const isInternal = link.resolvedUrl.startsWith('/');
                return (
                  <li key={link.id}>
                    {isInternal ? (
                      <Link href={link.resolvedUrl} className="hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors">
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.resolvedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors"
                      >
                        <span>{link.label}</span>
                        <ExternalLink className="w-3 h-3 opacity-70" />
                      </a>
                    )}
                  </li>
                );
              })}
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
            <div className="flex flex-col items-start gap-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#25D366]/20 hover:bg-[#25D366]/30 border border-[#25D366]/45 text-emerald-300 [html.light-theme_&]:text-emerald-700 text-xs font-bold transition-all"
              >
                <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                <span>WhatsApp: {displayPhone}</span>
              </a>

              {phoneDigits && (
                <a
                  href={`tel:${phoneDigits}`}
                  className="inline-flex items-center gap-1.5 text-[11px] text-gray-300 [html.light-theme_&]:text-slate-600 hover:text-rose-400 [html.light-theme_&]:hover:text-rose-600 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-rose-400" />
                  <span>Helpline: {displayPhone}</span>
                </a>
              )}
            </div>
            <div className="pt-1 text-[11px] text-gray-300 [html.light-theme_&]:text-slate-600">
              {settings?.footerPaymentLabel?.trim() || t('paymentPartners')}
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-white/10 [html.light-theme_&]:border-black/10 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-[11px] text-gray-400 [html.light-theme_&]:text-slate-500">
          <div>
            {settings?.footerCopyright?.trim() ||
              `© 2026 ${settings?.siteName || t('siteName')}. ${t('allRightsReserved')}`}
          </div>
          <div className="inline-flex items-center gap-1.5 text-gray-300 [html.light-theme_&]:text-slate-600">
            <span>Developed by</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-rose-600/20 to-cyan-500/20 border border-rose-500/35 [html.light-theme_&]:border-rose-400/40 font-black tracking-wider shadow-sm">
              <span className="text-rose-400 [html.light-theme_&]:text-rose-600">⚡</span>
              <span className="bg-gradient-to-r from-rose-400 via-pink-300 to-cyan-300 [html.light-theme_&]:from-rose-600 [html.light-theme_&]:via-pink-600 [html.light-theme_&]:to-cyan-600 bg-clip-text text-transparent">
                {settings?.footerDeveloperText?.trim() || 'ASIF IQBAL'}
              </span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

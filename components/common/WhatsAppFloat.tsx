'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { normalizeExternalUrl } from '@/lib/utils';

export const WHATSAPP_NUMBER_DISPLAY = '+880 1733-185830';
export const WHATSAPP_URL = 'https://wa.me/8801733185830?text=Hello%20Sonic%27s%20E-Shop!%20I%20would%20like%20to%20talk%20about%20a%20top-up.';
export const CALL_TEL_URL = 'tel:+8801733185830';

export function WhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M16.004 2.667C8.64 2.667 2.667 8.64 2.667 16c0 2.347.613 4.64 1.773 6.667L2.667 29.333l6.84-1.747A13.27 13.27 0 0 0 16.004 29.333C23.368 29.333 29.34 23.36 29.34 16c0-7.36-5.973-13.333-13.336-13.333Zm0 24.44c-2.08 0-4.12-.56-5.907-1.613l-.427-.253-4.067 1.04 1.08-3.96-.28-.44a11.09 11.09 0 0 1-1.707-5.88c0-6.133 4.987-11.12 11.12-11.12 6.133 0 11.12 4.987 11.12 11.12 0 6.133-4.987 11.12-11.12 11.12Zm6.107-8.333c-.333-.173-1.987-.973-2.293-1.093-.307-.107-.533-.173-.76.173-.227.333-.867 1.093-1.067 1.32-.2.227-.387.253-.72.08-.333-.173-1.413-.52-2.693-1.653-.987-.88-1.667-1.973-1.853-2.307-.2-.333-.027-.52.147-.68.147-.147.333-.387.507-.587.173-.2.227-.333.333-.56.12-.227.053-.427-.027-.587-.08-.173-.76-1.827-1.04-2.507-.267-.653-.547-.56-.76-.573-.2-.013-.427-.013-.653-.013-.227 0-.587.08-.893.427-.307.333-1.173 1.147-1.173 2.8s1.2 3.24 1.373 3.467c.173.227 2.36 3.6 5.72 5.053.8.347 1.427.547 1.907.707.8.253 1.533.213 2.107.133.64-.093 1.987-.813 2.267-1.6.28-.787.28-1.467.2-1.6-.08-.147-.307-.227-.64-.4Z" />
    </svg>
  );
}

export default function WhatsAppFloat() {
  const pathname = usePathname();
  const [liveUrl, setLiveUrl] = useState(WHATSAPP_URL);
  const [livePhone, setLivePhone] = useState(WHATSAPP_NUMBER_DISPLAY);

  useEffect(() => {
    if (pathname?.startsWith('/admin')) return;
    fetch('/api/site-data')
      .then(r => r.json())
      .then(json => {
        const s = json?.data?.settings;
        if (!s) return;
        const normalized = normalizeExternalUrl(s.whatsappUrl);
        if (normalized) setLiveUrl(normalized);
        if (s.supportPhone?.trim()) setLivePhone(s.supportPhone.trim());
      })
      .catch(() => {});
  }, [pathname]);

  // Hide on admin portal to avoid overlapping admin controls
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <div className="fixed bottom-16 right-3 sm:bottom-6 sm:right-5 z-40 group flex items-center gap-2">
      {/* Hover label on desktop */}
      <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0a1324]/95 [html.light-theme_&]:bg-white/95 border border-emerald-500/40 text-xs font-extrabold text-white [html.light-theme_&]:text-slate-900 shadow-xl backdrop-blur-xl opacity-0 translate-x-2 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 whitespace-nowrap">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        {livePhone} — Click to Talk on WhatsApp
      </span>

      <a
        href={liveUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={`Talk on WhatsApp (${livePhone})`}
        aria-label={`Talk on WhatsApp ${livePhone}`}
        className="relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-[0_8px_28px_rgba(37,211,102,0.45)] hover:shadow-[0_12px_36px_rgba(37,211,102,0.65)] border-2 border-white/30 transition-all duration-200 hover:scale-110 active:scale-95 cursor-pointer"
      >
        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-300 border-2 border-[#030712] [html.light-theme_&]:border-white animate-pulse" />
        <WhatsAppIcon className="w-6 h-6 sm:w-7 sm:h-7" />
      </a>
    </div>
  );
}

import React from 'react';
import Navbar from '@/components/common/Navbar';
import { getStoreData } from '@/lib/db';
import { normalizeExternalUrl } from '@/lib/utils';
import { WHATSAPP_NUMBER_DISPLAY, WHATSAPP_URL, WhatsAppIcon } from '@/components/common/WhatsAppFloat';
import { Phone, Clock, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact & Support',
  description: "Reach Sonic's E-Shop 24/7 customer support via WhatsApp or phone for top-ups and gaming gadget orders.",
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const data = await getStoreData();
  const games = (data.games || []).filter(g => !g.isArchived && g.active !== false);
  const phone = data.settings?.supportPhone?.trim() || WHATSAPP_NUMBER_DISPLAY;
  const whatsapp = normalizeExternalUrl(data.settings?.whatsappUrl) || WHATSAPP_URL;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar settings={data.settings} games={games} />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm text-[#0F172A]">
          <div className="border-b border-[#E2E8F0] pb-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#E11D48]/10 text-[#E11D48] text-xs font-extrabold uppercase">
              24/7 Support
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2">Contact Us</h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              Have a question about a Game Top-Up or Gaming Gadget order? Reach us directly.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 hover:border-emerald-400 transition-colors space-y-2"
            >
              <WhatsAppIcon className="w-6 h-6 text-emerald-600" />
              <div className="font-black text-sm text-[#0F172A]">WhatsApp Support</div>
              <div className="text-emerald-700 font-bold">{phone}</div>
            </a>

            <a
              href={`tel:${phone.replace(/[^\d+]/g, '')}`}
              className="p-4 rounded-2xl bg-[#F7F8FA] border border-[#E2E8F0] hover:border-[#E11D48]/40 transition-colors space-y-2"
            >
              <Phone className="w-6 h-6 text-[#E11D48]" />
              <div className="font-black text-sm text-[#0F172A]">Helpline Phone</div>
              <div className="text-[#1E293B] font-bold">{phone}</div>
            </a>

            <div className="p-4 rounded-2xl bg-[#F7F8FA] border border-[#E2E8F0] space-y-2">
              <Clock className="w-6 h-6 text-[#06B6D4]" />
              <div className="font-black text-sm text-[#0F172A]">Support Hours</div>
              <div className="text-[#64748B] font-semibold">Everyday • 10 AM – 12 AM (BST)</div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F7F8FA] border border-[#E2E8F0] flex items-center gap-3 text-xs text-[#1E293B]">
            <ShieldCheck className="w-5 h-5 text-[#10B981] flex-shrink-0" />
            <span>
              All digital top-ups are sourced from official channels, and all physical gadgets are shipped nationwide via Pathao, Steadfast, and RedX.
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

import React from 'react';
import Navbar from '@/components/common/Navbar';
import { getStoreData } from '@/lib/db';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Refund & Return Policy',
  description: "Refund and replacement policy for Digital Game Top-Ups and Physical Gaming Gadgets at Sonic's E-Shop Bangladesh.",
  alternates: { canonical: '/refund-policy' },
};

export default async function RefundPolicyPage() {
  const data = await getStoreData();
  const games = (data.games || []).filter(g => !g.isArchived && g.active !== false);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar settings={data.settings} games={games} />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm text-[#0F172A]">
          <div className="border-b border-[#E2E8F0] pb-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#E11D48]/10 text-[#E11D48] text-xs font-extrabold uppercase">
              Policy
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2">Refund &amp; Return Policy</h1>
            <p className="text-xs text-[#64748B] mt-1">Sonic&apos;s E-Shop • Bangladesh</p>
          </div>

          <section className="space-y-2 text-sm text-[#1E293B] leading-relaxed">
            <h2 className="font-black text-base text-[#0F172A]">1. Digital Game Top-Ups (UC, Coins, Robux)</h2>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>Digital top-ups delivered to the Player ID / Konami ID provided at checkout cannot be reversed or refunded once credited.</li>
              <li>If an order fails or cannot be fulfilled by our team, a <strong>100% full refund</strong> is issued to your bKash/Nagad number within 24 hours.</li>
              <li>Please double-check your Player UID / Username before confirming payment.</li>
            </ul>
          </section>

          <section className="space-y-2 text-sm text-[#1E293B] leading-relaxed">
            <h2 className="font-black text-base text-[#0F172A]">2. Physical Gaming Gadgets (Mice, Keyboards, Headsets, Controllers)</h2>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li><strong>7-Day Replacement Warranty:</strong> If a physical gadget arrives damaged, defective, or DOA (Dead on Arrival), notify us within 48 hours with an unboxing video for free replacement.</li>
              <li>Products with official brand warranty are covered according to the warranty badge listed on the product page.</li>
              <li>Returned items must include original box, cables, and accessories in unused condition.</li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}

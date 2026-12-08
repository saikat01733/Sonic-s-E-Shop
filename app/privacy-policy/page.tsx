import React from 'react';
import Navbar from '@/components/common/Navbar';
import { getStoreData } from '@/lib/db';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: "Privacy policy explaining how Sonic's E-Shop protects customer accounts, shipping addresses, and order data.",
  alternates: { canonical: '/privacy-policy' },
};

export default async function PrivacyPolicyPage() {
  const data = await getStoreData();
  const games = (data.games || []).filter(g => !g.isArchived && g.active !== false);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar settings={data.settings} games={games} />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-8 w-full">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm text-[#0F172A]">
          <div className="border-b border-[#E2E8F0] pb-4">
            <span className="inline-block px-3 py-1 rounded-full bg-[#E11D48]/10 text-[#E11D48] text-xs font-extrabold uppercase">
              Privacy
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2">Privacy Policy</h1>
            <p className="text-xs text-[#64748B] mt-1">Sonic&apos;s E-Shop • Bangladesh</p>
          </div>

          <div className="space-y-3 text-xs sm:text-sm text-[#1E293B] leading-relaxed">
            <p>
              <strong>Information We Collect:</strong> We collect only the details required to process your order—your name, email/phone, game UID or shipping address, and payment transaction reference.
            </p>
            <p>
              <strong>Security &amp; Confidentiality:</strong> Customer data is encrypted over HTTPS, passwords are hashed securely, and we never sell or share your personal details with third parties except courier partners (Pathao, Steadfast, RedX) strictly to deliver physical gadgets.
            </p>
            <p>
              <strong>Data Requests:</strong> You can update your profile anytime from your Account page or request deletion via our Contact page.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

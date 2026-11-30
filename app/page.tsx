import { getApprovedReviews, getStoreData } from '@/lib/db';
import HomeClient from '@/components/features/home/HomeClient';
import type { Metadata } from 'next';

export const revalidate = 60; // ISR cache 60s

export const metadata: Metadata = {
  title: "Sonic's E-Shop | Instant Game Top-Up Store Bangladesh (bKash & Nagad)",
  description:
    "Buy official eFootball™ Coins, PUBG Mobile UC, and Roblox Robux in Bangladesh at best BDT prices. 1-10 min delivery via bKash & Nagad on Sonic's E-Shop.",
  alternates: {
    canonical: '/',
  },
};

export default async function HomePage() {
  const [storeData, reviews] = await Promise.all([
    getStoreData(),
    getApprovedReviews(40),
  ]);
  const initialData = {
    settings: storeData.settings,
    trustBadges: storeData.trustBadges,
    games: (storeData.games || []).filter(g => !g.isArchived && g.active !== false),
    coupons: (storeData.coupons || []).filter(c => c.active !== false),
    reviews,
  };

  return <HomeClient initialData={initialData} />;
}

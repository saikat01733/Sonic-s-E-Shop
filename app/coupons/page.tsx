import { getStoreData } from '@/lib/db';
import CouponsClient from '@/components/features/coupons/CouponsClient';
import type { Metadata } from 'next';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Discount Coupons & Promo Vouchers BD',
  description:
    'Apply active Sonic’s E-Shop promo codes at checkout for instant cash discounts on eFootball Coins, PUBG Mobile UC, and Roblox Robux in Bangladesh.',
  alternates: {
    canonical: '/coupons',
  },
  openGraph: {
    title: "Special Coupons & Promo Vouchers | Sonic's E-Shop",
    description:
      'Claim instant BDT discount vouchers for eFootball, PUBG UC, and Roblox Robux top-up orders.',
    url: '/coupons',
  },
};

export default async function CouponsPage() {
  const storeData = await getStoreData();
  const initialData = {
    coupons: (storeData.coupons || []).filter(c => c.active !== false),
    games: (storeData.games || []).filter(g => !g.isArchived && g.active !== false),
    settings: storeData.settings,
  };

  return <CouponsClient initialData={initialData} />;
}

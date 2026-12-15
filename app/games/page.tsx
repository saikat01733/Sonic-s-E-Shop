import { getStoreData } from '@/lib/db';
import AllGamesClient from '@/components/features/games/AllGamesClient';
import type { Metadata } from 'next';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Gaming Gadgets & Game Top-Up Catalog — Bangladesh',
  description:
    'Shop official gaming gadgets (coolers, mice, keyboards, headsets, controllers) & instant game top-ups for eFootball™ Coins, PUBG Mobile UC, and Roblox Robux in Bangladesh.',
  keywords: [
    'gaming gadgets Bangladesh',
    'gaming accessories BD',
    'phone cooler BD',
    'gaming mouse keyboard Bangladesh',
    'eFootball coins BD',
    'PUBG UC Bangladesh',
    "Sonic's E-Shop",
  ],
  alternates: {
    canonical: '/games',
  },
  openGraph: {
    title: "Gaming Gadgets & Top-Up Catalog | Sonic's E-Shop",
    description:
      'Shop gaming gadgets with Cash on Delivery and instant digital game top-ups via bKash & Nagad in Bangladesh.',
    url: '/games',
  },
};

export default async function GamesPage() {
  const storeData = await getStoreData();
  const initialData = {
    games: (storeData.games || []).filter(g => !g.isArchived && g.active !== false),
    settings: storeData.settings,
  };

  return <AllGamesClient initialData={initialData} />;
}

import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sonic's E-Shop - Bangladesh's #1 Game Top-Up Store",
    short_name: "Sonic's E-Shop",
    description:
      'Instant automated game top-up store in Bangladesh for eFootball Coins, PUBG Mobile UC, and Roblox Robux via bKash & Nagad.',
    start_url: '/',
    display: 'standalone',
    background_color: '#030712',
    theme_color: '#e11d48',
    icons: [
      {
        src: '/logo.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}

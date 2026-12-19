import { notFound } from 'next/navigation';
import { getStoreData } from '@/lib/db';
import GameDetailClient from '@/components/features/games/GameDetailClient';
import type { Metadata } from 'next';
import { getCanonicalSiteUrl } from '@/lib/seo';

export const revalidate = 60;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const storeData = await getStoreData();
  const game = (storeData.games || []).find(
    g => g.slug === slug || g.id === slug
  );

  if (!game) {
    return {
      title: 'Game Not Found',
      robots: { index: false, follow: false },
    };
  }

  const siteUrl = getCanonicalSiteUrl();
  const isGadget = game.product_type === 'physical_gadget';
  const cleanDesc = (game.description || '')
    .replace(/^##\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  const title = isGadget
    ? `${game.name}${game.brand ? ` (${game.brand})` : ''} Price in Bangladesh`
    : /pubg|uc/i.test(game.name)
      ? `${game.name} — Best UC Shop & Instant Top-Up (BD & Global)`
      : `${game.name} — Instant Top-Up Shop (Bangladesh & Global)`;
  const description =
    cleanDesc.slice(0, 160) ||
    (isGadget
      ? `Buy ${game.name} in Bangladesh at best price. ${game.warranty || 'Official warranty'}, Cash on Delivery, bKash & Nagad at Sonic's E-Shop.`
      : `Buy ${game.name} instantly at Sonic's E-Shop — trusted UC shop & game top-up store for Bangladesh & global players via bKash & Nagad.`);

  return {
    title,
    description,
    keywords: isGadget
      ? [
          game.name,
          `${game.name} price in Bangladesh`,
          `${game.name} BD`,
          game.brand || 'Gaming Gear',
          'gaming gadgets Bangladesh',
          'gaming accessories BD',
          'buy gaming gear bKash Cash on Delivery',
          "Sonic's E-Shop",
        ]
      : [
          game.name,
          `${game.name} shop`,
          `buy ${game.name}`,
          `${game.name} BD`,
          `${game.name} Bangladesh`,
          `${game.name} global`,
          `${game.name} bKash`,
          `${game.name} Nagad`,
          ...(/pubg|uc/i.test(game.name)
            ? ['uc shop', 'uc shop bd', 'pubg uc', 'pubg uc shop', 'pubg uc buy', 'cheap pubg uc', 'পাবজি ইউসি', 'ইউসি শপ']
            : []),
          "Sonic's E-Shop",
        ],
    alternates: {
      canonical: `/games/${game.slug}`,
    },
    openGraph: {
      title: `${title} | Sonic's E-Shop`,
      description,
      url: `${siteUrl}/games/${game.slug}`,
      images: [{ url: game.poster || '/banner.webp', alt: game.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Sonic's E-Shop`,
      description,
      images: [game.poster || '/banner.webp'],
    },
  };
}

export async function generateStaticParams() {
  try {
    const storeData = await getStoreData();
    return (storeData.games || []).map(g => ({
      slug: g.slug,
    }));
  } catch {
    return [];
  }
}

export default async function GameDetailPage({ params }: Props) {
  const { slug } = await params;
  const storeData = await getStoreData();

  const game = (storeData.games || []).find(
    g => g.slug === slug || g.id === slug
  );

  if (!game) {
    notFound();
  }

  const activeGames = (storeData.games || []).filter(g => !g.isArchived && g.active !== false);
  const activeCoupons = (storeData.coupons || []).filter(c => c.active !== false);
  const siteUrl = getCanonicalSiteUrl();

  const validPrices = (game.packages || [])
    .map(p => Number(p.price))
    .filter(p => !isNaN(p) && p > 0);
  const lowPrice = validPrices.length > 0 ? Math.min(...validPrices) : 95;
  const highPrice = validPrices.length > 0 ? Math.max(...validPrices) : 9800;
  const isGadget = game.product_type === 'physical_gadget';
  const hasStock = (game.packages || []).some(p => p.stock !== false);
  const schemaImages = Array.from(new Set([game.poster, ...(game.gallery || [])].filter(Boolean)))
    .map(img => (img!.startsWith('http') ? img! : `${siteUrl}${img}`));

  const productSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": siteUrl },
          { "@type": "ListItem", "position": 2, "name": isGadget ? "Gaming Gadgets" : "All Games", "item": isGadget ? `${siteUrl}/games?type=gadgets` : `${siteUrl}/games` },
          { "@type": "ListItem", "position": 3, "name": game.name, "item": `${siteUrl}/games/${game.slug}` },
        ],
      },
      {
        "@type": "Product",
        "name": isGadget ? game.name : `${game.name} Top-Up`,
        "sku": game.id,
        "category": game.category_name || (isGadget ? 'Gaming Gadgets' : 'Game Top-Up'),
        "description": (game.description || '').replace(/^##\s+/gm, '').replace(/\*\*([^*]+)\*\*/g, '$1'),
        "image": schemaImages.length > 0 ? schemaImages : [`${siteUrl}/banner.webp`],
        "brand": { "@type": "Brand", "name": game.brand || game.category_name || "Sonic's E-Shop" },
        "offers": {
          "@type": "AggregateOffer",
          "url": `${siteUrl}/games/${game.slug}`,
          "priceCurrency": "BDT",
          "lowPrice": lowPrice,
          "highPrice": highPrice,
          "offerCount": validPrices.length || 1,
          "availability": hasStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        },
      },
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": `How long does ${game.name} top-up delivery take?`,
            "acceptedAnswer": {
              "@type": "Answer",
              "text": `Most ${game.name} top-ups on Sonic's E-Shop are delivered within 1 to 10 minutes via automated queue.`,
            },
          },
          {
            "@type": "Question",
            "name": `Is ${game.name} top-up safe in Bangladesh?`,
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes, all top-ups on Sonic's E-Shop are 100% genuine and safe via bKash and Nagad personal send money.",
            },
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <GameDetailClient
        initialGame={game}
        allGames={activeGames}
        settings={storeData.settings}
        coupons={activeCoupons}
      />
    </>
  );
}

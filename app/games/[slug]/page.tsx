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
  const title = `${game.name} Top-Up Bangladesh (bKash & Nagad)`;
  const description = game.description || `Instant automated ${game.name} top-up in Bangladesh via bKash & Nagad personal send-money. Delivery in 1-10 mins.`;

  return {
    title,
    description,
    keywords: [
      game.name,
      `${game.name} Bangladesh`,
      `${game.name} bKash`,
      `${game.name} Nagad`,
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

  const productSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": siteUrl },
          { "@type": "ListItem", "position": 2, "name": "All Games", "item": `${siteUrl}/games` },
          { "@type": "ListItem", "position": 3, "name": game.name, "item": `${siteUrl}/games/${game.slug}` },
        ],
      },
      {
        "@type": "Product",
        "name": `${game.name} Top-Up`,
        "description": game.description,
        "image": game.poster?.startsWith('http') ? game.poster : `${siteUrl}${game.poster || '/banner.webp'}`,
        "brand": { "@type": "Brand", "name": game.category_name || "Sonic's E-Shop" },
        "offers": {
          "@type": "AggregateOffer",
          "url": `${siteUrl}/games/${game.slug}`,
          "priceCurrency": "BDT",
          "lowPrice": lowPrice,
          "highPrice": highPrice,
          "offerCount": validPrices.length || 1,
          "availability": "https://schema.org/InStock",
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

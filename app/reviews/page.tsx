import type { Metadata } from 'next';
import { getApprovedReviews, getStoreData } from '@/lib/db';
import ReviewsClient from '@/components/features/reviews/ReviewsClient';
import { getCanonicalSiteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Verified Customer Reviews & Ratings',
  description:
    "Read real customer reviews and verified purchase ratings for Sonic's E-Shop game top-up orders in Bangladesh.",
  alternates: {
    canonical: '/reviews',
  },
  openGraph: {
    title: "Verified Customer Reviews & Ratings | Sonic's E-Shop",
    description:
      "See verified customer ratings and feedback for eFootball Coins, PUBG Mobile UC, and Roblox Robux orders.",
    url: '/reviews',
  },
};

export default async function ReviewsPage() {
  const [reviews, storeData] = await Promise.all([
    getApprovedReviews(200),
    getStoreData(),
  ]);

  const activeGames = (storeData.games || []).filter(g => !g.isArchived && g.active !== false);
  const siteUrl = getCanonicalSiteUrl();
  const total = reviews.length;
  const avg = total > 0
    ? Number((reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / total).toFixed(1))
    : 5.0;

  const reviewsSchema = total > 0
    ? {
        "@context": "https://schema.org",
        "@type": "OnlineStore",
        "name": "Sonic's E-Shop",
        "url": siteUrl,
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": avg,
          "bestRating": 5,
          "worstRating": 1,
          "ratingCount": total,
        },
      }
    : null;

  return (
    <>
      {reviewsSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(reviewsSchema) }}
        />
      )}
      <ReviewsClient
        initialReviews={reviews}
        initialData={{
          games: activeGames,
          settings: storeData.settings,
        }}
      />
    </>
  );
}

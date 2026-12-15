import { MetadataRoute } from 'next';
import { getStoreData } from '@/lib/db';
import { getCanonicalSiteUrl } from '@/lib/seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getCanonicalSiteUrl();
  const currentDate = new Date().toISOString();

  let games: { slug: string }[] = [];
  try {
    const data = await getStoreData();
    games = (data.games || []).filter(g => !g.isArchived && g.active !== false);
  } catch (e) {
    console.error('Error fetching games for sitemap:', e);
  }

  // Only list public, indexable pages (excludes auth/admin routes disallowed in robots.ts)
  const publicStaticRoutes = [
    { route: '', priority: 1.0, freq: 'daily' as const },
    { route: '/games', priority: 0.9, freq: 'daily' as const },
    { route: '/games?type=gadgets', priority: 0.9, freq: 'daily' as const },
    { route: '/games?type=topups', priority: 0.9, freq: 'daily' as const },
    { route: '/coupons', priority: 0.8, freq: 'weekly' as const },
    { route: '/reviews', priority: 0.8, freq: 'daily' as const },
    { route: '/contact', priority: 0.7, freq: 'monthly' as const },
    { route: '/refund-policy', priority: 0.6, freq: 'monthly' as const },
    { route: '/privacy-policy', priority: 0.6, freq: 'monthly' as const },
  ];

  const staticEntries: MetadataRoute.Sitemap = publicStaticRoutes.map(({ route, priority, freq }) => ({
    url: `${siteUrl}${route}`,
    lastModified: currentDate,
    changeFrequency: freq,
    priority,
  }));

  const gameEntries: MetadataRoute.Sitemap = games.map(game => ({
    url: `${siteUrl}/games/${game.slug}`,
    lastModified: currentDate,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  return [...staticEntries, ...gameEntries];
}

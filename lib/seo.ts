const DEFAULT_PRODUCTION_URL = 'https://sonic-s-e-shop.vercel.app';

/**
 * Canonical production base URL without trailing slash.
 * Ensures lowercase canonical URL even if fallback/typo exists in env.
 */
export function getCanonicalSiteUrl(): string {
  const envUrl = (
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '')
  ).trim();

  const normalized = envUrl.replace(/\/+$/, '');
  const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized);

  if (!normalized || isLocal || normalized.toLowerCase() === DEFAULT_PRODUCTION_URL) {
    return DEFAULT_PRODUCTION_URL;
  }

  return normalized;
}

import type { Metadata, Viewport } from 'next';
import './globals.css';
import { LanguageProvider } from '@/hooks/use-language';
import { AuthProvider } from '@/hooks/use-auth';
import { CartProvider } from '@/hooks/use-cart';
import BottomDock from '@/components/common/BottomDock';
import WhatsAppFloat from '@/components/common/WhatsAppFloat';
import VisitorTracker from '@/components/common/VisitorTracker';
import CompletedOrderReviewPrompt from '@/components/common/CompletedOrderReviewPrompt';
import CartDrawer from '@/components/common/CartDrawer';
import { Analytics } from '@vercel/analytics/next';
import { getCanonicalSiteUrl } from '@/lib/seo';

const siteUrl = getCanonicalSiteUrl();
const googleVerification =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
  process.env.GOOGLE_SITE_VERIFICATION ||
  undefined;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Sonic's E-Shop",
  title: {
    default: "Sonic's E-Shop — PUBG UC Shop, eFootball Coins, Roblox & Gaming Gadgets BD",
    template: "%s | Sonic's E-Shop",
  },
  description: "Trusted PUBG UC Shop & Game Top-Up Store in Bangladesh & worldwide. Buy instant PUBG Mobile UC, eFootball 2026 Coins, Roblox Robux, Free Fire Diamonds & genuine gaming gadgets via bKash, Nagad & COD.",
  keywords: [
    "Sonic's E-Shop",
    "Sonics E Shop",
    "sonic-s-e-shop",
    "uc shop",
    "uc shop bd",
    "uc shop bangladesh",
    "pubg uc",
    "pubg uc shop",
    "pubg uc bd",
    "buy pubg uc",
    "pubg mobile uc",
    "pubg uc top up",
    "pubg uc top up bd",
    "pubg uc bkash",
    "pubg uc nagad",
    "cheap pubg uc",
    "instant pubg uc",
    "game top up Bangladesh",
    "game top up BD",
    "game top up global",
    "eFootball coins Bangladesh",
    "eFootball coins shop",
    "Roblox Robux Bangladesh",
    "Roblox Robux shop",
    "Free Fire diamond top up BD",
    "gaming gadgets Bangladesh",
    "gaming accessories BD",
    "phone cooler Bangladesh",
    "gaming mouse keyboard BD",
    "bKash game top up",
    "Nagad game top up",
    "ইউসি শপ",
    "পাবজি ইউসি শপ",
    "পাবজি ইউসি টপ আপ",
    "পাবজি ইউসি",
    "ইফুটবল কয়েন",
    "গেম টপ আপ বাংলাদেশ",
  ],
  authors: [{ name: "ASIF IQBAL" }],
  creator: "ASIF IQBAL",
  publisher: "Sonic's E-Shop",
  category: "gaming",
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
  openGraph: {
    title: "Sonic's E-Shop — PUBG UC Shop, eFootball Coins, Roblox & Gaming Gadgets",
    description: "Instant PUBG Mobile UC, eFootball Coins, Roblox Robux & gaming gadgets with 100% safe delivery via bKash, Nagad & COD.",
    url: siteUrl,
    siteName: "Sonic's E-Shop",
    locale: "en_US",
    alternateLocale: ["bn_BD"],
    type: "website",
    images: [{ url: "/banner.webp", width: 1200, height: 630, alt: "Sonic's E-Shop - PUBG UC Shop & Game Top-Up Store" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Sonic's E-Shop — PUBG UC Shop, eFootball Coins & Gaming Gadgets",
    description: "Buy instant PUBG Mobile UC, eFootball Coins, Roblox Robux & gaming gadgets via bKash, Nagad & COD.",
    images: ["/banner.webp"],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: '/icon.png',
    shortcut: '/favicon.ico',
  },
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#E11D48',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const schemaData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        "url": siteUrl,
        "name": "Sonic's E-Shop",
        "alternateName": ["Sonics E-Shop", "Sonic E-Shop Bangladesh"],
        "inLanguage": ["en", "bn"],
        "potentialAction": {
          "@type": "SearchAction",
          "target": `${siteUrl}/games?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "OnlineStore",
        "@id": `${siteUrl}/#store`,
        "name": "Sonic's E-Shop",
        "alternateName": ["UC Shop BD", "PUBG UC Shop Bangladesh", "Sonics E-Shop"],
        "url": siteUrl,
        "logo": `${siteUrl}/icon.png`,
        "image": `${siteUrl}/banner.webp`,
        "description": "Trusted PUBG UC Shop, digital game top-up store & gaming gadgets shop serving Bangladesh and worldwide gamers. Instant PUBG Mobile UC, eFootball Coins, Roblox Robux, and Free Fire Diamonds via bKash & Nagad.",
        "telephone": "+8801733185830",
        "currenciesAccepted": "BDT",
        "paymentAccepted": "bKash, Nagad, Cash on Delivery",
        "priceRange": "৳50 - ৳25000",
        "areaServed": [
          { "@type": "Country", "name": "Bangladesh" },
          { "@type": "Country", "name": "India" },
          { "@type": "Country", "name": "Pakistan" },
          { "@type": "Country", "name": "United Arab Emirates" },
          { "@type": "Country", "name": "Saudi Arabia" },
          { "@type": "Country", "name": "Malaysia" },
          { "@type": "Country", "name": "United Kingdom" },
          { "@type": "Country", "name": "United States" },
        ],
        "contactPoint": {
          "@type": "ContactPoint",
          "telephone": "+8801733185830",
          "contactType": "customer service",
          "areaServed": ["BD", "IN", "PK", "AE", "SA", "MY", "GB", "US"],
          "availableLanguage": ["English", "Bengali"],
        },
      },
    ],
  };

  return (
    <html lang="en" className="light-theme" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
        />
      </head>
      <body className="antialiased selection:bg-[#E11D48] selection:text-white relative min-h-screen bg-[#F7F8FA] text-[#0F172A]">
        <AuthProvider>
          <LanguageProvider>
            <CartProvider>
            {/* Deep Ocean Blue Ambient Lighting Engine */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
              <div className="ambient-glow-ocean" />
              <div className="ambient-glow-cobalt" />
              <div className="ambient-glow-midnight" />
              <div className="ambient-glow-ice" />
              <div className="refractive-grid" />
            </div>

            {/* Main App Page Content Container */}
            <div className="relative z-10 flex flex-col min-h-screen pb-20 sm:pb-16">
              {children}
            </div>

            {/* Apple VisionOS Floating Ocean Glass Bottom Navigation Dock */}
            <BottomDock />

            {/* Floating WhatsApp Direct Talk Button (+880 1733-185830) */}
            <WhatsAppFloat />

            {/* Auto-popup Review Modal once logged-in user receives completed order */}
            <CompletedOrderReviewPrompt />

            {/* Built-in Visitor/IP Tracker + Vercel Web Analytics */}
            <CartDrawer />
            <VisitorTracker />
            <Analytics />
            </CartProvider>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

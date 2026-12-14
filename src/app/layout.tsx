import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import FloatingActions from "@/components/FloatingActions";
import BottomNav from "@/components/BottomNav";
import CookieConsent from "@/components/CookieConsent";
import { headers } from "next/headers";
import { serializeJsonLd } from "@/lib/seo";
import { META_PIXEL_ID } from "@/lib/meta-pixel";

const cairo = localFont({
  src: "./fonts/cairo-variable.woff2",
  weight: "200 1000",
  display: "swap",
  variable: "--font-cairo",
});

const outfit = localFont({
  src: "./fonts/outfit-variable.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-outfit",
});

// ─── Metadata ──────────────────────────────────────────────────────────────
export async function generateMetadata(): Promise<Metadata> {
  const siteUrl = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://the-vitahub.com').replace(/\/+$/, '');
  const isEn = (await headers()).get("x-lang") === "en";

  const titleDefault = isEn
    ? "The VitaHub | Original Vitamins & Supplements Store in Egypt"
    : "The VitaHub | متجر المكملات والفيتامينات الأصلي بمصر";
  const description = isEn
    ? "Shop 100% original imported dietary supplements, vitamins, proteins, and wellness products in Egypt at The VitaHub with fast delivery."
    : "تسوق أفضل المكملات الغذائية، الفيتامينات، البروتينات، حوارق الدهون، ومنتجات الرشاقة الأصلية 100% في مصر مع The VitaHub (ذا فيتا هوب). توصيل سريع ودعم طبي متخصص.";
  const ogTitle = isEn
    ? "The VitaHub | Original Vitamins & Supplements Store in Egypt"
    : "The VitaHub | متجر المكملات الغذائية والفيتامينات الأصلي في مصر";

  return {
    title: {
      default: titleDefault,
      template: "%s | The VitaHub"
    },
    description,
    keywords: isEn
      ? ["vitamins Egypt", "dietary supplements", "original supplements", "whey protein", "creatine", "omega 3", "vitamin D", "The VitaHub"]
      : [
          "فيتامينات", "مكملات غذائية", "بروتينات مصر", "مكملات جيم", "Vitamins Egypt",
          "فيتامينات أصلية", "واي بروتين", "كرياتين", "The VitaHub", "ذا فيتا هوب", "ذا فيتاهوب", "فيتا هوب", "فيتاهوب", "VitaHub", "متجر مكملات غذائية",
          "صحة ورشاقة", "مكملات مستوردة", "شراء فيتامينات مصر", "أوميجا 3", "فيتامين د"
        ],
    authors: [{ name: "The VitaHub Team", url: siteUrl }],
    metadataBase: new URL(siteUrl),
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
    openGraph: {
      title: ogTitle,
      description,
      url: isEn ? `${siteUrl}/?lang=en` : siteUrl,
      siteName: "The VitaHub",
      locale: isEn ? "en_US" : "ar_EG",
      type: "website",
      images: [
        {
          url: "/logo-header.jpg",
          width: 1024,
          height: 682,
          alt: "The VitaHub Premium Supplements"
        }
      ]
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description,
      images: ["/logo-header.jpg"],
    },
    icons: {
      icon: "/favicon.ico",
      shortcut: "/favicon.ico",
      apple: "/favicon.ico",
    },
    verification: {
      google: "HQafwMSqWBmmU1Y1QVxosnsDRkdLHXUdt1KEZrTRIIc",
    },
  };
}

// ─── Viewport ───────────────────────────────────────────────────────────────
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: '#2e7d5e',
};

// ─── JSON-LD Structured Data (Server-side — يُقرأ بواسطة محركات البحث) ──────
function JsonLdSchema({ lang }: { lang: 'ar' | 'en' }) {
  const siteUrl = (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://the-vitahub.com').replace(/\/+$/, '');
  const isEn = lang === 'en';
  const suffix = isEn ? '?lang=en' : '';

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        "url": `${siteUrl}/`,
        "name": "The VitaHub",
        "alternateName": ["ذا فيتا هوب", "ذا فيتاهوب", "فيتا هوب", "VitaHub"],
        "description": isEn
          ? "Original dietary supplements and vitamins store in Egypt"
          : "متجر المكملات الغذائية والفيتامينات الأصلي الأول في مصر",
        "publisher": { "@id": `${siteUrl}/#organization` },
        "inLanguage": ["ar-EG", "en"],
        "potentialAction": [
          {
            "@type": "SearchAction",
            "target": {
              "@type": "EntryPoint",
              "urlTemplate": `${siteUrl}/products?search={search_term_string}${isEn ? '&lang=en' : ''}`
            },
            "query-input": "required name=search_term_string"
          }
        ]
      },
      {
        "@type": "OnlineStore",
        "@id": `${siteUrl}/#organization`,
        "name": "The VitaHub Egypt",
        "alternateName": ["The VitaHub", "ذا فيتا هوب", "فيتا هوب"],
        "url": `${siteUrl}/`,
        "logo": `${siteUrl}/logo-header.jpg`,
        "image": `${siteUrl}/logo-header.jpg`,
        "description": isEn
          ? "Shop 100% original imported dietary supplements, vitamins, proteins, and wellness products in Egypt at The VitaHub."
          : "تسوق أفضل المكملات الغذائية، الفيتامينات، البروتينات، حوارق الدهون، ومنتجات الرشاقة الأصلية 100% في مصر مع The VitaHub.",
        "telephone": "+201201450111",
        "email": "the.vitaminshub@gmail.com",
        "priceRange": "$$",
        "areaServed": {
          "@type": "Country",
          "name": "Egypt"
        },
        "currenciesAccepted": "EGP",
        "paymentAccepted": ["InstaPay", "Cash", "Mobile Wallet"],
        "hasOfferCatalog": {
          "@type": "OfferCatalog",
          "name": isEn ? "The VitaHub Products" : "منتجات The VitaHub",
          "itemListElement": [
            { "@type": "OfferCatalog", "name": isEn ? "Vitamins & Dietary Supplements" : "فيتامينات ومكملات غذائية" },
            { "@type": "OfferCatalog", "name": isEn ? "Protein & Sports Nutrition" : "بروتين ومكملات رياضية" },
            { "@type": "OfferCatalog", "name": isEn ? "Health & Fitness" : "صحة ورشاقة" }
          ]
        },
        "address": {
          "@type": "PostalAddress",
          "streetAddress": isEn ? "Mostafa El-Nahas St, Nasr City" : "شارع مصطفى النحاس، مدينة نصر",
          "addressLocality": isEn ? "Cairo" : "القاهرة",
          "addressRegion": isEn ? "Cairo" : "القاهرة",
          "postalCode": "11511",
          "addressCountry": "EG"
        },
        "openingHoursSpecification": {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
          "opens": "00:00",
          "closes": "23:59"
        }
      },
      {
        "@type": "SiteNavigationElement",
        "@id": `${siteUrl}/#site-navigation`,
        "name": isEn
          ? ["Home", "Products", "Categories", "Offers", "Brands", "Health Tips", "Shipping", "Returns"]
          : ["الرئيسية", "المنتجات", "الأقسام", "العروض", "العلامات التجارية", "نصائح طبية", "الشحن", "الاسترجاع"],
        "url": [
          `${siteUrl}/${suffix}`,
          `${siteUrl}/products${suffix}`,
          `${siteUrl}/categories${suffix}`,
          `${siteUrl}/offers${suffix}`,
          `${siteUrl}/brands${suffix}`,
          `${siteUrl}/health-tips${suffix}`,
          `${siteUrl}/shipping${suffix}`,
          `${siteUrl}/returns${suffix}`
        ]
      }
    ]
  };

  // تعقيم آمن لمنع XSS في JSON-LD
  const safeJson = serializeJsonLd(jsonLd);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJson }}
    />
  );
}

// ─── Imports for Client Providers ───────────────────────────────────────────
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { AuthProvider } from "@/context/AuthContext";
import { ModalProvider } from "@/context/ModalContext";
import { LanguageProvider } from "@/context/LanguageContext";
import ConsoleManager from "@/components/ConsoleManager";
import ScrollRestoration from "@/components/ScrollRestoration";
import TrackingPixels from "@/components/TrackingPixels";

// ─── Root Layout ────────────────────────────────────────────────────────────
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const lang = (await headers()).get("x-lang") === "en" ? "en" : "ar";
  const fbPixelId = META_PIXEL_ID;
  const googleAnalyticsId = (process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID || process.env.GOOGLE_ANALYTICS_ID || '').trim();
  const tiktokPixelId = (process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || process.env.TIKTOK_PIXEL_ID || '').trim();
  const snapchatPixelId = (process.env.NEXT_PUBLIC_SNAPCHAT_PIXEL_ID || process.env.SNAPCHAT_PIXEL_ID || '').trim();

  return (
    <html
      lang={lang}
      dir={lang === "en" ? "ltr" : "rtl"}
      className={`h-full antialiased ${cairo.variable} ${outfit.variable}`}
    >
      <head>
        <JsonLdSchema lang={lang} />
        <script
          id="meta-pixel-base"
          dangerouslySetInnerHTML={{
            __html: `!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${fbPixelId}');
fbq.disablePushState = true;
while(window._fbqQueue && window._fbqQueue.length) {
  fbq.apply(window, window._fbqQueue.shift());
}
var pvId = window.__vhInitPvId || (window.__vhInitPvId = 'pv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9));
fbq('track', 'PageView', {}, { eventID: pvId });`,
          }}
        />
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src={`https://www.facebook.com/tr?id=${fbPixelId}&ev=PageView&noscript=1`}
            alt=""
          />
        </noscript>
      </head>
      <body className="min-h-full flex flex-col font-cairo overflow-x-hidden">
        {/* Skip Navigation — إمكانية الوصول (WCAG 2.4.1) */}
        <a
          href="#main-content"
          className={`sr-only focus:not-sr-only focus:fixed focus:top-4 ${lang === "en" ? "focus:left-4" : "focus:right-4"} focus:z-[9999] focus:bg-primary focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:font-bold focus:text-sm`}
        >
          {lang === "en" ? "Skip to main content" : "التخطي للمحتوى الرئيسي"}
        </a>

        <ConsoleManager />
        <ScrollRestoration />
        <TrackingPixels
          googleAnalyticsId={googleAnalyticsId}
          tiktokPixelId={tiktokPixelId}
          snapchatPixelId={snapchatPixelId}
        />
        <LanguageProvider>
          <AuthProvider>
            <ModalProvider>
              <CartProvider>
                <WishlistProvider>
                  {children}
                  <FloatingActions />
                  <BottomNav />
                  <CookieConsent />
                </WishlistProvider>
              </CartProvider>
            </ModalProvider>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

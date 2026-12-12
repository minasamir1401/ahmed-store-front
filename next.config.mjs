const BACKEND_URL = process.env.BACKEND_URL || 'https://api.the-vitahub.com';

const nextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  compress: true,
  experimental: {
    proxyTimeout: 900000,
    // Excel accepts 200 MiB files; leave room for the multipart envelope.
    proxyClientMaxBodySize: '202mb',
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 80, 85],
    deviceSizes: [640, 750, 828, 1080, 1200, 1600],
    imageSizes: [64, 96, 128, 256, 384, 480],
    minimumCacheTTL: 2592000,
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: 'localhost' },
    ],
    localPatterns: [
      {
        pathname: '/uploads/**',
      },
      {
        pathname: '/api/catalog/image/**',
      },
      {
        pathname: '/**',
      },
    ],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  // Security Headers
  async headers() {
    return [
      {
        source: '/(frame.png|frame.webp|logo-header.jpg|favicon.ico)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/uploads/product-frames/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, HEAD, OPTIONS' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
        ],
      },
      {
        source: '/(facebook-feed\\.xml|facebook-feed\\.csv|facebook-catalog\\.xml|catalog-feed\\.xml|google-feed\\.xml)',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, HEAD, OPTIONS' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
        ],
      },
      {
        source: '/api/catalog/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, HEAD, OPTIONS' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
        ],
      },
      {
        source: '/uploads/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, HEAD, OPTIONS' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()'
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://connect.facebook.net https://www.googletagmanager.com https://analytics.tiktok.com https://sc-static.net https://accounts.google.com",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' data: https://fonts.gstatic.com",
              "img-src 'self' data: blob: https: http:",
              [
                "connect-src 'self' https://the-vitahub.com https://api.the-vitahub.com",
                ...(process.env.NODE_ENV !== 'production' ? ["http://localhost:5000 http://localhost:5050 http://127.0.0.1:5050"] : []),
                "https://www.google-analytics.com https://analytics.google.com https://connect.facebook.net https://www.facebook.com https://analytics.tiktok.com https://tr.snapchat.com https://accounts.google.com",
              ].join(' '),
              "frame-src 'self' https://accounts.google.com https://www.facebook.com",
              ...(process.env.NODE_ENV === 'production' ? ["upgrade-insecure-requests"] : []),
            ].join('; ')
          },
          ...(process.env.NODE_ENV === 'production'
            ? [{
                key: 'Strict-Transport-Security',
                value: 'max-age=63072000; includeSubDomains; preload'
              }]
            : []),
          { key: 'X-XSS-Protection', value: '1; mode=block' },
        ],
      },
    ];
  },

  // ─── 301 Redirects (Canonicalization) ──────────────────────────────────────
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'host',
            value: 'www.the-vitahub.com',
          },
        ],
        destination: 'https://the-vitahub.com/:path*',
        permanent: true, // 301 Redirect
      },
      // Redirect old /track URL to /order-status (avoids ad blocker blocking)
      {
        source: '/track',
        destination: '/order-status',
        permanent: true,
      },
    ];
  },

  // ─── API Rewrites ──────────────────────────────────────────────────────────
  async rewrites() {
    return [
      // Accept the catalog URL used in Commerce Manager through the existing XML handler.
      {
        source: '/facebook-catalog.xml',
        destination: '/facebook-feed.xml',
      },
      {
        source: '/api/:path*',
        destination: `${BACKEND_URL}/api/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${BACKEND_URL}/uploads/:path*`,
      },
      {
        source: '/facebook-feed.xml',
        destination: `${BACKEND_URL}/api/catalog/facebook-feed.xml`,
      },
      {
        source: '/facebook-feed.csv',
        destination: `${BACKEND_URL}/api/catalog/facebook-feed.csv`,
      },
      {
        source: '/catalog-feed.xml',
        destination: `${BACKEND_URL}/api/catalog/facebook-feed.xml`,
      },
      {
        source: '/google-feed.xml',
        destination: `${BACKEND_URL}/api/catalog/google-feed.xml`,
      },
    ];
  },
};

export default nextConfig;

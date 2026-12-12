import { NextRequest, NextResponse } from 'next/server'


export function proxy(request: NextRequest) {
  // Detect language from search params (?lang=en) or default to 'ar'
  const lang = !request.nextUrl.pathname.startsWith('/admin') && request.nextUrl.searchParams.get('lang') === 'en' ? 'en' : 'ar'

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-lang', lang)

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
}

export const config = {
  // Skip API, uploads, feeds, sitemaps, and static assets so Next does not buffer/clone request bodies unnecessarily.
  matcher: [
    '/((?!api(?:/|$)|uploads(?:/|$)|(?:facebook-feed\\.(?:xml|csv)|facebook-catalog\\.xml|catalog-feed\\.xml|google-feed\\.xml|sitemap\\.xml|robots\\.txt)(?:/|$)|_next/static|_next/image|favicon\\.ico|logo.*|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)).*)',
  ],
}

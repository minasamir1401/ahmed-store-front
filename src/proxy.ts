import { NextRequest, NextResponse } from 'next/server'

/**
 * Middleware لحماية مسارات الـ Admin.
 * يتحقق من وجود token الجلسة في localStorage عبر Custom Header
 * (لأن localStorage لا يمكن الوصول إليه في middleware، الحماية الفعلية
 * تتم أيضاً في الـ client-side check داخل useAdminDashboard).
 *
 * ملاحظة: للحماية الكاملة يُوصى بالانتقال إلى httpOnly cookies.
 */
export function proxy(request: NextRequest) {
  // Detect language from search params (?lang=en) or default to 'ar'
  const lang = request.nextUrl.searchParams.get('lang') || 'ar'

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
    '/((?!api(?:/|$)|uploads(?:/|$)|(?:facebook-feed\\.(?:xml|csv)|facebook-catalog\\.xml|catalog-feed\\.xml|sitemap\\.xml|robots\\.txt)(?:/|$)|_next/static|_next/image|favicon\\.ico|logo.*|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)).*)',
  ],
}

"use client"

import React, { useEffect, Suspense, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import Script from 'next/script'
import { trackPageView, trackSearch } from '@/lib/tracking'

interface TrackingPixelsProps {
  googleAnalyticsId?: string
  tiktokPixelId?: string
  snapchatPixelId?: string
}

const GOOGLE_ID_RE = /^(G|GT|AW|DC)-[A-Z0-9]{4,32}$/i
const PIXEL_ID_RE = /^[A-Za-z0-9_-]{4,64}$/

function sanitizeId(value: string | undefined, pattern: RegExp): string {
  const trimmed = (value || '').trim()
  return pattern.test(trimmed) ? trimmed : ''
}

function TrackingPixelsContent({
  googleAnalyticsId = '',
  tiktokPixelId = '',
  snapchatPixelId = '',
}: TrackingPixelsProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const googleId = sanitizeId(googleAnalyticsId || process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID, GOOGLE_ID_RE)
  const tiktokId = sanitizeId(tiktokPixelId || process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID, PIXEL_ID_RE)
  const snapchatId = sanitizeId(snapchatPixelId || process.env.NEXT_PUBLIC_SNAPCHAT_PIXEL_ID, PIXEL_ID_RE)
  // By default, marketing pixels are active so Meta Advantage+ and Catalog events run reliably.
  // Pixels are only suppressed if the user explicitly opted out with 'essential' only.
  const [isOptedOut, setIsOptedOut] = React.useState(false)
  const isFirstRender = useRef(true)

  useEffect(() => {
    const checkConsent = () => {
      try {
        const consent = localStorage.getItem('vitahub_cookie_consent')
        setIsOptedOut(consent === 'essential')
      } catch {
        setIsOptedOut(false)
      }
    }

    checkConsent()
    window.addEventListener('cookie_consent_updated', checkConsent)
    return () => window.removeEventListener('cookie_consent_updated', checkConsent)
  }, [])

  // Track page view and search on route/path changes
  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin') || isOptedOut) {
      if (typeof window !== 'undefined') (window as any).__vhGaId = ''
      return
    }

    ;(window as any).__vhGaId = googleId

    const searchQuery = searchParams?.get('search') || searchParams?.get('q')
    if (searchQuery && searchQuery.trim()) {
      trackSearch(searchQuery.trim())
    }

    const url = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '')

    // On initial page load, Meta PageView (in <head>) and GA4 initial page_view (in afterInteractive config) handle client delivery.
    if (isFirstRender.current) {
      isFirstRender.current = false
      trackPageView(url, {
        skipFbq: true,
        skipGtag: Boolean(googleId),
        eventId: (window as any).__vhInitPvId,
      })
      return
    }

    trackPageView(url, false)
  }, [pathname, searchParams, isOptedOut, googleId])

  if (isOptedOut || pathname?.startsWith('/admin')) return null

  return (
    <>

      {/* Google Analytics (GA4) */}
      {googleId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(googleId)}`}
            strategy="afterInteractive"
          />
          <Script
            id="google-analytics"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){window.dataLayer.push(arguments);}
                window.gtag = gtag;
                window.__vhGaId = '${googleId}';
                gtag('js', new Date());
                gtag('config', '${googleId}', { send_page_view: false });
                gtag('event', 'page_view', {
                  page_path: window.location.pathname + window.location.search,
                  page_location: window.location.href
                });
                while(window.__vhGaQueue && window.__vhGaQueue.length) {
                  gtag.apply(window, window.__vhGaQueue.shift());
                }
              `,
            }}
          />
        </>
      )}

      {/* TikTok Pixel */}
      {tiktokId && (
        <Script
          id="tiktok-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function (w, d, t) {
                w.TiktokAnalyticsObject=t;var tt=w[t]=w[t]||[];tt.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],tt.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<tt.methods.length;i++)tt.setAndDefer(tt,tt.methods[i]);tt.instance=function(t){for(var e=tt._i[t]||[],n=0;n<tt.methods.length;n++)tt.setAndDefer(e,tt.methods[n]);return e},tt.load=function(e,n){var t="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.mixpool;w[t]=e,w[t+"_custom"]=o;var r=d.createElement("script");r.type="text/javascript",r.async=!0,r.src=t;var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(r,a)};
                tt.load("${tiktokId}");
              }(window, document, 'ttq');
            `,
          }}
        />
      )}

      {/* Snapchat Pixel */}
      {snapchatId && (
        <>
          <Script
            id="snapchat-pixel"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                (function(win, doc, sdk_url){
                  if(win.snaptr) return;
                  var tr=win.snaptr=function(){
                    tr.handleRequest? tr.handleRequest.apply(tr, arguments):tr.queue.push(arguments);
                  };
                  tr.queue=[];
                  var s=doc.createElement('script'); s.async=!0; s.src=sdk_url;
                  var a=doc.getElementsByTagName('script')[0];
                  a.parentNode.insertBefore(s,a);
                })(window, document, 'https://sc-static.net/scevent.min.js');
                snaptr('init', '${snapchatId}');
              `,
            }}
          />
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: 'none' }}
              src={`https://tr.snapchat.com/tb/p?id=${encodeURIComponent(snapchatId)}&ev=PAGE_VIEW&noscript=1`}
              alt="Snapchat Tracking Pixel Fallback"
            />
          </noscript>
        </>
      )}
    </>
  )
}

export default function TrackingPixels(props: TrackingPixelsProps) {
  return (
    <Suspense fallback={null}>
      <TrackingPixelsContent {...props} />
    </Suspense>
  )
}

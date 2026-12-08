import { NextRequest, NextResponse } from 'next/server'

const REQUEST_TIMEOUT_MS = 12000

function getBackendBaseUrls() {
  const raw = [process.env.BACKEND_URL, process.env.NEXT_PUBLIC_API_URL]

  const cleaned = raw
    .filter((value): value is string => Boolean(value && value.trim()))
    .map((value) => value.replace(/\/+$/, ''))

  return Array.from(new Set(cleaned))
}

function defaultCacheControl(encodedPath: string) {
  const isImmutable = encodedPath.startsWith('product-frames/') || /-w[a-f0-9]{12}\.webp$/i.test(encodedPath)
  return isImmutable
    ? 'public, max-age=31536000, immutable'
    : 'public, max-age=604800, stale-while-revalidate=86400'
}

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const params = await context.params
  const backendBaseUrls = getBackendBaseUrls()
  const query = request.nextUrl.search

  if (backendBaseUrls.length === 0) {
    return NextResponse.json({ error: 'Backend URL is not configured' }, { status: 500 })
  }

  // Create clean headers to avoid forwarding cookies, host, and proxy headers (like X-Forwarded-Host)
  // which can cause the backend server/CDN to reject the request with a 400 Bad Request.
  const headers = new Headers()
  for (const headerName of ['user-agent', 'accept', 'if-none-match', 'if-modified-since']) {
    const value = request.headers.get(headerName)
    if (value) headers.set(headerName, value)
  }

  let lastError: any

  for (const baseUrl of backendBaseUrls) {
    if (request.signal?.aborted) {
      return new NextResponse(null, { status: 499 })
    }

    const encodedPath = params.path.map((segment) => {
      let decoded = segment
      try {
        decoded = decodeURIComponent(segment)
      } catch {
        decoded = segment
      }
      return encodeURIComponent(decoded)
    }).join('/')
    const targetUrl = `${baseUrl}/uploads/${encodedPath}${query}`
    const controller = new AbortController()
    const abortFromClient = () => controller.abort()
    request.signal?.addEventListener('abort', abortFromClient, { once: true })
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    try {
      const response = await fetch(targetUrl, {
        method: 'GET',
        headers,
        signal: controller.signal
      })

      clearTimeout(timeout)
      request.signal?.removeEventListener('abort', abortFromClient)

      if (response.status === 404) {
        await response.body?.cancel().catch(() => {})
        continue
      }

      if (response.status !== 304 && !response.ok) {
        await response.body?.cancel().catch(() => {})
        throw new Error(`Status ${response.status}`)
      }

      const responseHeaders = new Headers({
        'cache-control': response.headers.get('cache-control') || defaultCacheControl(encodedPath),
        'access-control-allow-origin': '*',
        'cross-origin-resource-policy': 'cross-origin',
      })
      for (const headerName of ['content-type', 'content-length', 'etag', 'last-modified']) {
        const value = response.headers.get(headerName)
        if (value) responseHeaders.set(headerName, value)
      }

      if (response.status === 304) {
        await response.body?.cancel().catch(() => {})
        return new NextResponse(null, { status: 304, headers: responseHeaders })
      }

      if (!responseHeaders.has('content-type')) {
        responseHeaders.set('content-type', 'application/octet-stream')
      }

      const payload = response.body ?? (await response.arrayBuffer())
      return new NextResponse(payload, {
        status: response.status,
        headers: responseHeaders,
      })
    } catch (error: any) {
      clearTimeout(timeout)
      request.signal?.removeEventListener('abort', abortFromClient)
      if (request.signal?.aborted) {
        return new NextResponse(null, { status: 499 })
      }
      lastError = error
      console.error(`Uploads proxy failed for ${targetUrl}:`, error.message)
    }
  }

  if (lastError) {
    return new NextResponse(null, { status: 502 })
  }

  return new NextResponse(null, { status: 404 })
}

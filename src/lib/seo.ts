export async function getServerSiteUrl(): Promise<string> {
  const configuredUrl = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '')
  }

  return 'https://the-vitahub.com'
}

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
}

export function splitSeoKeywords(...sources: Array<string | null | undefined>): string[] {
  const seen = new Set<string>()
  const keywords: string[] = []

  for (const source of sources) {
    if (!source) continue
    for (const part of String(source).split(/[,،\n|]+/)) {
      const cleaned = part.trim()
      if (!cleaned) continue
      const key = cleaned.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      keywords.push(cleaned)
    }
  }

  return keywords
}

export function resolveBrandLabel(
  brand: { name?: string | null; nameEn?: string | null } | null | undefined,
  isEn = false,
  fallback = 'The VitaHub'
): string {
  const candidate = ((isEn && brand?.nameEn) || brand?.name || '').trim()
  if (!candidate || /^other$/i.test(candidate)) {
    return fallback
  }
  return candidate
}

export function safeDecodeParam(param: string): string {
  try {
    return decodeURIComponent(param)
  } catch {
    return param
  }
}

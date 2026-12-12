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

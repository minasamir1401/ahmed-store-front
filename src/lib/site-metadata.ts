import type { Metadata } from 'next'

const siteName = 'The VitaHub'
const defaultImage = '/logo-header.jpg'

const normalizePageTitle = (rawTitle: string): string =>
  rawTitle.replace(/\s*\|\s*The VitaHub(?:\s+Egypt)?\s*$/i, '').trim()

type PublicPageMetadataInput = {
  title: string
  description: string
  path: string
  keywords?: string[]
  image?: string
  isEn?: boolean
  siteUrl?: string
  canonicalPath?: string
  noindex?: boolean
  includeHreflang?: boolean
  includeCanonical?: boolean
}

export const publicPageMetadata = ({ 
  title, 
  description, 
  path, 
  keywords, 
  image = defaultImage,
  isEn = false,
  siteUrl = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://the-vitahub.com',
  canonicalPath,
  noindex = false,
  includeHreflang = true,
  includeCanonical = true
}: PublicPageMetadataInput): Metadata => {
  const cleanSiteUrl = siteUrl.replace(/\/+$/, '')
  const basePath = `${cleanSiteUrl}${path}`
  const targetCanonical = canonicalPath
    ? `${cleanSiteUrl}${canonicalPath.startsWith('/') ? '' : '/'}${canonicalPath}`
    : (isEn ? `${basePath}${basePath.includes('?') ? '&' : '?'}lang=en` : basePath)
  const imageUrl = image.startsWith('http') ? image : `${cleanSiteUrl}${image.startsWith('/') ? '' : '/'}${image}`
  const pageTitle = normalizePageTitle(title)
  const socialTitle = `${pageTitle} | ${siteName}`

  return {
    title: pageTitle,
    description,
    keywords,
    metadataBase: new URL(cleanSiteUrl),
    ...(includeCanonical ? {
      alternates: {
        canonical: targetCanonical,
        ...(includeHreflang && !noindex ? {
          languages: {
            'ar': basePath,
            'en': `${basePath}${basePath.includes('?') ? '&' : '?'}lang=en`,
            'ar-EG': basePath,
            'en-EG': `${basePath}${basePath.includes('?') ? '&' : '?'}lang=en`,
            'x-default': basePath
          }
        } : {})
      }
    } : {}),
    robots: noindex
      ? {
          index: false,
          follow: true,
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        },
    openGraph: {
      title: socialTitle,
      description,
      url: targetCanonical,
      siteName,
      locale: isEn ? 'en_US' : 'ar_EG',
      type: 'website',
      images: [
        {
          url: imageUrl,
          width: 800,
          height: 600,
          alt: socialTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [imageUrl],
    },
  }
}

export const privatePageMetadata = (title: string, path: string = ''): Metadata => {
  const siteUrl = 'https://the-vitahub.com'
  const pageTitle = normalizePageTitle(title)
  return {
    title: pageTitle,
    metadataBase: new URL(siteUrl),
    ...(path ? { alternates: { canonical: `${siteUrl}${path}` } } : {}),
    robots: {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    },
  }
}

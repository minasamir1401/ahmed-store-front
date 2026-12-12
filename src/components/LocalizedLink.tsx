'use client'

import Link from 'next/link'
import type { ComponentProps } from 'react'
import { useLanguage } from '@/context/LanguageContext'

export default function LocalizedLink({ href, ...props }: ComponentProps<typeof Link>) {
  const { language } = useLanguage()
  if (language === 'en' && typeof href === 'string' && /^\/(?!\/|admin\b|api\b|uploads\b|shipping\b|returns\b)/.test(href)) {
    const [path, hash] = href.split(/#(.*)/)
    if (!/[?&]lang=/.test(path)) {
      href = path + (path.includes('?') ? '&' : '?') + 'lang=en' + (hash ? '#' + hash : '')
    }
  }
  return <Link href={href} {...props} />
}

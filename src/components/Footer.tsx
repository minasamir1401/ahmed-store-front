"use client"

import React from 'react'
import Link from '@/components/LocalizedLink'
import Image from 'next/image'
import { useLanguage } from '@/context/LanguageContext'

export default function Footer() {
  const { t, dir, language } = useLanguage()
  const [whatsappNumber, setWhatsappNumber] = React.useState('01201450111')
  const [newsletterEmail, setNewsletterEmail] = React.useState('')
  const [newsletterStatus, setNewsletterStatus] = React.useState<'idle' | 'success' | 'invalid'>('idle')

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletterEmail.trim())) {
      setNewsletterStatus('invalid')
      return
    }
    try {
      localStorage.setItem('vitahub_newsletter_email', newsletterEmail.trim())
    } catch {}
    setNewsletterEmail('')
    setNewsletterStatus('success')
  }

  React.useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.whatsapp_number) setWhatsappNumber(data.whatsapp_number)
      })
      .catch(err => console.error('Error fetching settings in Footer:', err))
  }, [])

  return (
    <footer data-nosnippet className="bg-[#f7f7f7] border-t border-gray-200 pt-10 pb-24 md:pb-8 mt-auto">
      <div className="max-w-screen-xl mx-auto px-2 xs:px-4" dir={dir}>

        {/* Main grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 xs:gap-8 pb-8 border-b border-gray-200">

          {/* About — spans full width on tiny screens */}
          <div className="col-span-2 md:col-span-1 space-y-3">
            {/* Logo */}
            <div className="flex items-center" dir="ltr">
              <Image src="/logo-footer.jpg" alt="The VitaHub Logo" width={160} height={80} className="h-20 w-auto object-contain" />
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              {t('footer_about_desc')}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <Link href="/about" className="text-xs font-bold text-emerald-700 hover:underline">
                {t('footer_about_us')}
              </Link>
              <span className="text-gray-300">|</span>
              <a
                href={`https://wa.me/20${whatsappNumber.replace(/^0/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-emerald-700 hover:underline"
              >
                WhatsApp
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h3 className="text-sm font-black text-gray-800">{t('footer_quick_links')}</h3>
            <ul className="space-y-2 text-xs text-gray-600">
              <li><Link href="/about" className="hover:text-emerald-700 transition-colors">{t('footer_about_us')}</Link></li>
              <li><Link href="/products" className="hover:text-emerald-700 transition-colors">{t('nav_products')}</Link></li>
              <li><Link href="/product-directory" className="hover:text-emerald-700 transition-colors">{language === 'en' ? 'Product directory' : 'دليل المنتجات'}</Link></li>
              <li><Link href="/offers" className="hover:text-emerald-700 transition-colors">{t('nav_offers')}</Link></li>
              <li><Link href="/brands" className="hover:text-emerald-700 transition-colors">{t('nav_brands')}</Link></li>
              <li><Link href="/health-tips" className="hover:text-emerald-700 transition-colors">{t('nav_health_tips')}</Link></li>
              <li><Link href="/faq" className="hover:text-emerald-700 transition-colors">{t('footer_faq')}</Link></li>
            </ul>
          </div>

          {/* Policies */}
          <div className="space-y-3">
            <h3 className="text-sm font-black text-gray-800">{t('footer_policies')}</h3>
            <ul className="space-y-2 text-xs text-gray-600">
              <li><Link href="/shipping" className="hover:text-emerald-700 transition-colors">{t('footer_shipping')}</Link></li>
              <li><Link href="/returns" className="hover:text-emerald-700 transition-colors">{t('footer_returns')}</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-emerald-700 transition-colors">{t('footer_privacy')}</Link></li>
              <li><Link href="/order-status" className="hover:text-emerald-700 transition-colors">{t('nav_track_order')}</Link></li>
              <li><Link href="/bmi-calculator" className="hover:text-emerald-700 transition-colors">{t('nav_bmi')}</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="col-span-2 md:col-span-1 space-y-3">
            <h3 className="text-sm font-black text-gray-800">{t('footer_contact_us')}</h3>
            <ul className="space-y-2 text-xs text-gray-600">
              <li className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                the.vitaminshub@gmail.com
              </li>
              <li className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.67 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.57 1.18h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 7 7l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 23 16.92z"/></svg>
                <a href={`https://wa.me/20${whatsappNumber.replace(/^0/, '')}`} target="_blank" rel="noopener noreferrer" className="hover:text-emerald-600 transition-colors">
                  {whatsappNumber}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                {t('footer_address')}
              </li>
            </ul>
            <form onSubmit={handleNewsletterSubmit} className="space-y-1.5 pt-1">
              <div className="flex gap-2">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => {
                    setNewsletterEmail(e.target.value)
                    if (newsletterStatus !== 'idle') setNewsletterStatus('idle')
                  }}
                  placeholder={t('footer_newsletter_placeholder')}
                  aria-label="Newsletter email subscription"
                  className="flex-1 min-w-0 h-9 border border-gray-300 rounded-lg px-3 text-xs focus:outline-none focus:border-emerald-600"
                />
                <button type="submit" style={{ background: '#2e7d5e' }} className="px-3 h-9 text-white rounded-lg text-xs font-bold hover:opacity-90 transition-opacity whitespace-nowrap flex-shrink-0 cursor-pointer">
                  {t('footer_subscribe')}
                </button>
              </div>
              {newsletterStatus === 'success' && (
                <p className="text-[11px] font-bold text-emerald-700">
                  {language === 'en' ? 'Subscribed successfully.' : 'تم تسجيل بريدك بنجاح.'}
                </p>
              )}
              {newsletterStatus === 'invalid' && (
                <p className="text-[11px] font-bold text-red-600">
                  {language === 'en' ? 'Please enter a valid email address.' : 'يرجى إدخال بريد إلكتروني صحيح.'}
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-5">
          <p className="text-[10px] text-gray-500 text-center sm:text-right">{t('footer_rights')}</p>
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <span className="border border-gray-300 rounded px-2 py-0.5 text-[10px] font-bold text-gray-600">Instapay</span>
            <span className="text-[11px] font-black text-[#1A1F71] tracking-wider">VISA</span>
            <div className="flex items-center">
              <div className="w-4 h-4 rounded-full bg-red-500 opacity-90"></div>
              <div className="w-4 h-4 rounded-full bg-yellow-400 -ml-2 opacity-90"></div>
            </div>
            <span className="text-[11px] font-bold text-gray-700"> Pay</span>
          </div>
        </div>

      </div>
    </footer>
  )
}

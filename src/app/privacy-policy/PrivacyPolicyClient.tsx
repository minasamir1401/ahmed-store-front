"use client"

import React from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { useLanguage } from '@/context/LanguageContext'

export default function PrivacyPolicyClient() {
  const { t, dir } = useLanguage()

  return (
    <>
      <Header />
      <main className="min-h-screen bg-slate-50 py-20" dir={dir}>
        <div className="container mx-auto px-4 max-w-4xl bg-white p-12 rounded-[3rem] shadow-sm">
          <h1 className="text-4xl font-black mb-8">{t('policy_privacy_heading')}</h1>
          <h2 className="sr-only">
            {dir === 'ltr' ? 'Privacy Policy & Data Protection' : 'سياسة الخصوصية وحماية البيانات'}
          </h2>
          <div className="text-base sm:text-lg text-slate-600 leading-relaxed whitespace-pre-line">
            {t('policy_privacy_content')}
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

"use client"

import React, { createContext, useContext, useEffect } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { translations, translateText } from '@/lib/translations'

type Language = 'ar' | 'en';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  translate: (text: string) => string;
  toggleLanguage: () => void;
  dir: 'rtl' | 'ltr';
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const params = useSearchParams()
  const isAdmin = pathname.startsWith('/admin')
  const language: Language = !isAdmin && params.get('lang') === 'en' ? 'en' : 'ar'

  // The URL controls the initial HTML and client navigation, including back/forward.
  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
    if (!isAdmin) {
      try { localStorage.setItem('vitamins_hub_lang', language) } catch {}
    }
  }, [language, isAdmin])

  const setLanguage = (lang: Language) => {
    if (isAdmin || lang === language) return
    const url = new URL(window.location.href)
    if (lang === 'en') url.searchParams.set('lang', 'en')
    else url.searchParams.delete('lang')
    router.push(url.pathname + url.search + url.hash, { scroll: false })
  }

  const toggleLanguage = () => {
    setLanguage(language === 'ar' ? 'en' : 'ar');
  };

  const t = (key: string): string => {
    const activeLang = isAdmin ? 'ar' : language;
    return translations[activeLang]?.[key] || translations['ar']?.[key] || key;
  };

  const translate = (text: string): string => {
    const activeLang = isAdmin ? 'ar' : language;
    return translateText(text, activeLang);
  };

  const dir = isAdmin ? 'rtl' : (language === 'ar' ? 'rtl' : 'ltr');

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, translate, toggleLanguage, dir }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

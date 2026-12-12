"use client"

import React, { useState, useEffect, useRef } from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Link from '@/components/LocalizedLink'
import Image from 'next/image'
import { Loader2, Calendar, Clock, ChevronLeft, ChevronRight } from 'lucide-react'
import ProductCard from '@/components/ProductCard'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '@/context/LanguageContext'
import SkeletonCard from '@/components/ui/SkeletonCard'
import { newestProducts } from '@/lib/product-display'
import { productDisplayImages } from '@/lib/product-images'
import { getCategoryUrlParam, getProductUrlParam } from '@/lib/slug'
import SafeImage from '@/components/SafeImage'

interface HomeClientProps {
  initialProducts?: any[]
  initialHero?: any
  initialCategories?: any[]
  initialArticles?: any[]
}

export default function HomeClient({
  initialProducts = [],
  initialHero = null,
  initialCategories = [],
  initialArticles = []
}: HomeClientProps) {
  const { t, language, translate, dir } = useLanguage()
  
  const [products, setProducts] = useState<any[]>(() => {
    const ordered = newestProducts(initialProducts)
    return ordered.slice(0, 5)
  })
  const [hero, setHero] = useState<any>(initialHero)
  const [categories, setCategories] = useState<any[]>(initialCategories)
  const [allProducts, setAllProducts] = useState<any[]>(() => newestProducts(initialProducts))
  const [articles, setArticles] = useState<any[]>(() => initialArticles.slice(0, 3))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentSlide, setCurrentSlide] = useState(0)

  // Safe parsing of slides list from hero data
  const slides = React.useMemo(() => {
    if (!hero || !hero.slides) return [];
    try {
      const parsed = JSON.parse(hero.slides);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch (e) {
      console.error("Failed to parse hero slides:", e);
    }
    return [];
  }, [hero]);

  // Autoplay slider interval
  useEffect(() => {
    if (slides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [slides]);

  // Categories Carousel state and autoplay
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const [isCatPaused, setIsCatPaused] = useState(false);

  const scrollCategories = (direction: 'next' | 'prev') => {
    if (!categoryScrollRef.current) return;
    const el = categoryScrollRef.current;
    const scrollStep = 220;
    const isRtl = language === 'ar';
    const delta = direction === 'next' ? (isRtl ? -scrollStep : scrollStep) : (isRtl ? scrollStep : -scrollStep);
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!categories || categories.length <= 3 || isCatPaused) return;
    const timer = setInterval(() => {
      if (!categoryScrollRef.current) return;
      const el = categoryScrollRef.current;
      const isRtl = language === 'ar';
      const scrollStep = 200;
      const maxScroll = el.scrollWidth - el.clientWidth;
      const currentPos = Math.abs(el.scrollLeft);

      if (currentPos >= maxScroll - 20) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        const delta = isRtl ? -scrollStep : scrollStep;
        el.scrollBy({ left: delta, behavior: 'smooth' });
      }
    }, 3500);
    return () => clearInterval(timer);
  }, [categories, isCatPaused, language]);

  const loadData = () => {
    setLoading(true)
    setError(null)

    const fetchJson = async (url: string, timeoutMs = 12000) => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), timeoutMs)
      try {
        const res = await fetch(url, { signal: controller.signal })
        clearTimeout(timer)
        const contentType = res.headers.get('content-type') || ''
        const isJson = contentType.includes('application/json')
        const body = isJson ? await res.json() : await res.text()

        if (!res.ok) {
          const message = isJson
            ? body?.error || body?.message
            : `Request failed with status ${res.status}`
          throw new Error(message || 'Unexpected API error')
        }
        return body
      } catch (err: any) {
        clearTimeout(timer)
        if (err.name === 'AbortError') {
          throw new Error(language === 'ar' ? 'انتهت مدة انتظار الطلب. يرجى المحاولة مرة أخرى.' : 'Request timed out. Please try again.')
        }
        throw err
      }
    }

    Promise.all([
      fetchJson('/api/products'),
      fetchJson('/api/hero'),
      fetchJson('/api/categories'),
      fetchJson('/api/medical-tips').catch(err => {
        console.error("Failed to load articles:", err)
        return []
      })
    ])
      .then(([productsData, heroData, categoriesData, articlesData]) => {
        const orderedProducts = newestProducts(Array.isArray(productsData) ? productsData : [])
        setProducts(orderedProducts.slice(0, 5))
        setHero(heroData)
        setCategories(Array.isArray(categoriesData) ? categoriesData : [])
        setAllProducts(orderedProducts)
        setArticles(Array.isArray(articlesData) ? articlesData.slice(0, 3) : [])
        setError(null)
        setLoading(false)
      })
      .catch(err => {
        console.error(err)
        setError(language === 'ar'
          ? "عذراً، فشل تحميل المنتجات والبيانات. يرجى التأكد من اتصالك بالشبكة وإعادة المحاولة."
          : "Sorry, failed to load products and data. Please check your connection and try again."
        )
        setLoading(false)
      })
  }

  // Only run client-side fetch if server-side fetch returned empty lists (fallback/development)
  useEffect(() => {
    if (initialProducts.length === 0 && !initialHero) {
      queueMicrotask(() => loadData())
    }
  }, [initialProducts.length, initialHero])

  const features = [
    {
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2e7d5e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>,
      title: t('feature_shipping_title'),
      sub: t('feature_shipping_desc'),
    },
    {
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2e7d5e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
      title: t('feature_returns_title'),
      sub: t('feature_returns_desc'),
    },
    {
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2e7d5e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
      title: t('feature_quality_title'),
      sub: t('feature_quality_desc'),
    },
    {
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2e7d5e" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.67 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.57 1.18h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 7 7l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 23 16.92z"/></svg>,
      title: t('feature_support_title'),
      sub: t('feature_support_desc'),
    },
  ]

  return (
    <>
      <Header />

      <main id="main-content" className="flex-1 pb-20 md:pb-0 bg-white relative overflow-hidden w-full">
        
        {/* Visually Hidden H1 for SEO */}
        <h1 className="sr-only">
          {language === 'ar' 
            ? "The VitaHub | ذا فيتا هوب | متجر المكملات الغذائية والفيتامينات الأصلي في مصر" 
            : "The VitaHub | Original Vitamins & Dietary Supplements Store in Egypt"}
        </h1>
        
        {/* Elite Ambient Glow Circles */}
        <div className="absolute top-20 right-10 w-96 h-96 bg-emerald-100 rounded-full blur-[110px] opacity-40 pointer-events-none animate-pulse-glow" />
        <div className="absolute top-[400px] left-10 w-96 h-96 bg-amber-100 rounded-full blur-[110px] opacity-30 pointer-events-none animate-pulse-glow" />

        {/* Hero Section */}
        <section className="bg-transparent pt-4 pb-6 relative z-10">
          <div className="max-w-screen-xl mx-auto px-4" dir={dir}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <motion.div 
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                className="lg:col-span-2 rounded-2xl sm:rounded-[2.5rem] overflow-hidden relative shadow-md hover-shine border border-slate-100 glow-primary-hover aspect-[2/1] sm:aspect-[2/1] lg:aspect-auto lg:h-[440px]"
                style={{ background: '#e8f5f0' }}
              >
                {!hero ? (
                  <div className={`absolute inset-0 bg-slate-100/80 animate-pulse flex items-center ${language === 'ar' ? 'pr-6 xs:pr-8 md:pr-16' : 'pl-6 xs:pl-8 md:pl-16'}`}>
                    <div className="space-y-3 w-full max-w-md">
                      <div className="h-6 xs:h-8 md:h-12 bg-slate-200 rounded-xl w-3/4 animate-pulse" />
                      <div className="h-3 xs:h-4 bg-slate-200 rounded-xl w-1/2 animate-pulse" />
                      <div className="h-8 xs:h-10 bg-slate-200 rounded-xl w-28 mt-4 animate-pulse" />
                    </div>
                  </div>
                ) : slides.length > 0 ? (
                  <div className="absolute inset-0 w-full h-full">
                    <AnimatePresence mode="wait">
                      <motion.div
                         key={currentSlide}
                         initial={{ opacity: 0, x: dir === 'rtl' ? 50 : -50 }}
                         animate={{ opacity: 1, x: 0 }}
                         exit={{ opacity: 0, x: dir === 'rtl' ? -50 : 50 }}
                         transition={{ duration: 0.6 }}
                         className="absolute inset-0 flex items-center w-full h-full"
                      >
                        {(() => {
                          const slide = slides[currentSlide];
                          const hasContent = Boolean(
                            translate(slide?.title)?.trim() || 
                            translate(slide?.subtitle)?.trim()
                          );
                          const slideLink = slide?.buttonLink || '/products';
                          const slideImage = translate(slide?.image) || 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=700&q=80';
                          const slideAlt = translate(slide?.title) ? `${translate(slide.title)} - The VitaHub` : 'The VitaHub';

                          return (
                            <>
                              {hasContent ? (
                                <>
                                  <div className={`absolute top-1/2 -translate-y-1/2 z-10 max-w-[160px] xs:max-w-xs sm:max-w-md md:max-w-lg ${
                                    language === 'ar' 
                                      ? 'right-4 xs:right-8 md:right-16 text-right' 
                                      : 'left-4 xs:left-8 md:left-16 text-left'
                                  }`}>
                                    <motion.h2
                                      initial={{ opacity: 0, x: dir === 'rtl' ? 40 : -40 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      transition={{ delay: 0.2, duration: 0.5 }}
                                      className="text-lg xs:text-2xl sm:text-3xl md:text-5xl font-black text-slate-800 mb-1.5 sm:mb-3 leading-tight"
                                    >
                                      {translate(slide.title)}
                                    </motion.h2>
                                    <motion.p 
                                      initial={{ opacity: 0, x: dir === 'rtl' ? 30 : -30 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      transition={{ delay: 0.3, duration: 0.5 }}
                                      className="text-[9px] xs:text-xs md:text-sm font-bold text-slate-600 mb-4 sm:mb-8 leading-relaxed"
                                    >
                                      {translate(slide.subtitle)}
                                    </motion.p>
                                    <motion.div
                                      initial={{ opacity: 0, scale: 0.9 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      transition={{ delay: 0.4, duration: 0.3 }}
                                    >
                                      <Link href={slideLink} className="inline-block px-5 py-2.5 sm:px-10 sm:py-4 text-white rounded-2xl text-[9px] xs:text-xs font-black bg-primary hover:bg-[#235f47] transition-all hover:scale-105 shadow-lg shadow-emerald-700/10 cursor-pointer glow-primary">
                                        {translate(slide.buttonText) || (language === 'ar' ? 'تسوق الآن' : 'Shop Now')}
                                      </Link>
                                    </motion.div>
                                  </div>

                                  <div className="absolute inset-0 w-full h-full">
                                    <Image 
                                      src={slideImage} 
                                      fill
                                      preload={currentSlide === 0}
                                      loading="eager"
                                      fetchPriority="high"
                                      quality={80}
                                      className="object-cover" 
                                      sizes="(max-width: 1024px) 100vw, 66vw"
                                      alt={slideAlt}
                                    />
                                  </div>
                                  <div className={`absolute inset-0 z-[1] ${
                                    language === 'ar'
                                      ? 'bg-gradient-to-l from-[#e8f5f0]/95 via-[#e8f5f0]/50 to-transparent'
                                      : 'bg-gradient-to-r from-[#e8f5f0]/95 via-[#e8f5f0]/50 to-transparent'
                                  }`} />
                                </>
                              ) : (
                                <Link href={slideLink} className="absolute inset-0 w-full h-full block group cursor-pointer" aria-label={slideAlt}>
                                  <Image 
                                    src={slideImage} 
                                    fill
                                    preload={currentSlide === 0}
                                    loading="eager"
                                    fetchPriority="high"
                                    quality={80}
                                    className="object-cover group-hover:scale-[1.01] transition-transform duration-500" 
                                    sizes="(max-width: 1024px) 100vw, 66vw"
                                    alt={slideAlt}
                                  />
                                </Link>
                              )}
                            </>
                          );
                        })()}
                      </motion.div>
                    </AnimatePresence>

                    {/* Navigation Dots */}
                    {slides.length > 1 && (
                      <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-20">
                        {slides.map((_, i) => (
                          <button
                            key={i}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setCurrentSlide(i);
                            }}
                            className={`h-2 rounded-full transition-all duration-350 cursor-pointer ${
                              currentSlide === i ? 'bg-primary w-6' : 'bg-slate-300/80 backdrop-blur-sm w-2 hover:bg-slate-400'
                            }`}
                            aria-label={`${language === 'ar' ? 'الانتقال للشريحة' : 'Go to slide'} ${i + 1}: ${translate(slides[i]?.title || '')}`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  (() => {
                    const hasHeroContent = Boolean(
                      translate(hero.title)?.trim() || 
                      translate(hero.subtitle)?.trim()
                    );
                    const heroLink = hero.buttonLink || '/products';
                    const heroImg = translate(hero.image) || 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=700&q=80';
                    const heroAlt = translate(hero.title) ? `${translate(hero.title)} - The VitaHub` : 'The VitaHub';

                    if (!hasHeroContent) {
                      return (
                        <Link href={heroLink} className="absolute inset-0 w-full h-full block group cursor-pointer" aria-label={heroAlt}>
                          <Image 
                            src={heroImg} 
                            fill
                            preload
                            loading="eager"
                            fetchPriority="high"
                            quality={80}
                            className="object-cover group-hover:scale-[1.01] transition-transform duration-500" 
                            sizes="(max-width: 1024px) 100vw, 66vw"
                            alt={heroAlt}
                          />
                        </Link>
                      );
                    }

                    return (
                      <div className="absolute inset-0 flex items-center">
                        <div className={`absolute top-1/2 -translate-y-1/2 z-10 max-w-[160px] xs:max-w-xs sm:max-w-md md:max-w-lg ${
                          language === 'ar' 
                            ? 'right-4 xs:right-8 md:right-16 text-right' 
                            : 'left-4 xs:left-8 md:left-16 text-left'
                        }`}>
                          <motion.h2
                            initial={{ opacity: 0, x: dir === 'rtl' ? 40 : -40 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.3, duration: 0.6 }}
                            className="text-lg xs:text-2xl sm:text-3xl md:text-5xl font-black text-slate-800 mb-1.5 sm:mb-3 leading-tight"
                          >
                            {translate(hero.title)}
                          </motion.h2>
                          <motion.p 
                            initial={{ opacity: 0, x: dir === 'rtl' ? 30 : -30 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.5, duration: 0.6 }}
                            className="text-[9px] xs:text-xs md:text-sm font-bold text-slate-600 mb-4 sm:mb-8 leading-relaxed"
                          >
                            {translate(hero.subtitle)}
                          </motion.p>
                          <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.6, duration: 0.4 }}
                          >
                            <Link href={heroLink} className="inline-block px-5 py-2.5 sm:px-10 sm:py-4 text-white rounded-2xl text-[9px] xs:text-xs font-black bg-primary hover:bg-[#235f47] transition-all hover:scale-105 shadow-lg shadow-emerald-700/10 cursor-pointer glow-primary">
                              {translate(hero.buttonText) || (language === 'ar' ? 'تسوق الآن' : 'Shop Now')}
                            </Link>
                          </motion.div>
                        </div>
                        
                        <motion.div
                          initial={false}
                          animate={{ scale: 1, opacity: 1 }}
                          className="absolute inset-0 w-full h-full"
                        >
                          <Image
                            src={heroImg}
                            fill
                            preload
                            loading="eager"
                            fetchPriority="high"
                            quality={80}
                            className="object-cover"
                            sizes="(max-width: 1024px) 100vw, 66vw"
                            alt={heroAlt}
                          />
                        </motion.div>
                        <div className={`absolute inset-0 z-[1] ${
                          language === 'ar'
                            ? 'bg-gradient-to-l from-[#e8f5f0]/95 via-[#e8f5f0]/50 to-transparent'
                            : 'bg-gradient-to-r from-[#e8f5f0]/95 via-[#e8f5f0]/50 to-transparent'
                        }`} />
                      </div>
                    );
                  })()
                )}
              </motion.div>

              <div className="grid grid-cols-2 lg:flex lg:flex-col gap-3 sm:gap-4 lg:gap-6 lg:h-[440px]">
                <motion.div
                  initial={false}
                  animate={{ opacity: 1, x: 0 }}
                  className="w-full aspect-[2/1] lg:aspect-auto lg:flex-1"
                >
                  <Link href={hero?.side1Link || '/categories'} className="h-full w-full rounded-2xl sm:rounded-[2rem] overflow-hidden relative flex items-center bg-[#f0f7f4] border border-slate-100/50 shadow-sm hover:shadow-md hover:scale-[1.02] transition-all group block">
                    {!hero ? <div className="absolute inset-0 bg-slate-100 animate-pulse" /> : (
                      <>
                        <Image 
                          src={translate(hero.side1Image)} 
                          fill 
                          loading="eager"
                          fetchPriority="high"
                          quality={80}
                          className="object-cover opacity-100 group-hover:scale-105 transition-transform duration-500" 
                          sizes="(max-width: 1024px) 50vw, 33vw" 
                          alt="Categories Banner" 
                        />
                        {(translate(hero.side1Title) || translate(hero.side1Desc)) && (
                          <div className={`relative z-10 p-4 sm:p-6 w-full ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                            <h2 className={`text-xs xs:text-sm sm:text-lg font-black text-slate-800 ${
                              language === 'ar' 
                                ? 'border-r-[3px] sm:border-r-4 border-emerald-500 pr-1.5 sm:pr-3' 
                                : 'border-l-[3px] sm:border-l-4 border-emerald-500 pl-1.5 sm:pl-3'
                            }`}>{translate(hero.side1Title)}</h2>
                            <p className={`text-[8px] xs:text-[10px] sm:text-xs text-slate-600 font-bold mt-1 sm:mt-2 ${
                              language === 'ar' ? 'pr-2.5 sm:pr-4' : 'pl-2.5 sm:pl-4'
                            }`}>{translate(hero.side1Desc)}</p>
                          </div>
                        )}
                      </>
                    )}
                  </Link>
                </motion.div>

                <motion.div
                  initial={false}
                  animate={{ opacity: 1, x: 0 }}
                  className="w-full aspect-[2/1] lg:aspect-auto lg:flex-1"
                >
                  <Link href={hero?.side2Link || '/offers'} className="h-full w-full rounded-2xl sm:rounded-[2rem] overflow-hidden relative flex items-center bg-[#faf5f0] border border-slate-100/50 shadow-sm hover:shadow-md hover:scale-[1.02] transition-all group block">
                    {!hero ? <div className="absolute inset-0 bg-slate-100 animate-pulse" /> : (
                      <>
                        <Image 
                          src={translate(hero.side2Image)} 
                          fill 
                          loading="eager"
                          fetchPriority="high"
                          quality={80}
                          className="object-cover opacity-100 group-hover:scale-105 transition-transform duration-500" 
                          sizes="(max-width: 1024px) 50vw, 33vw" 
                          alt="Offers Banner" 
                        />
                        {(translate(hero.side2Title) || translate(hero.side2Desc)) && (
                          <div className={`relative z-10 p-4 sm:p-6 w-full ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                            <h2 className={`text-xs xs:text-sm sm:text-lg font-black text-slate-800 ${
                              language === 'ar' 
                                ? 'border-r-[3px] sm:border-r-4 border-amber-500 pr-1.5 sm:pr-3' 
                                : 'border-l-[3px] sm:border-l-4 border-amber-500 pl-1.5 sm:pl-3'
                            }`}>{translate(hero.side2Title)}</h2>
                            <p className={`text-[8px] xs:text-[10px] sm:text-xs text-slate-600 font-bold mt-1 sm:mt-2 ${
                              language === 'ar' ? 'pr-2.5 sm:pr-4' : 'pl-2.5 sm:pl-4'
                            }`}>{translate(hero.side2Desc)}</p>
                          </div>
                        )}
                      </>
                    )}
                  </Link>
                </motion.div>
              </div>

            </div>

            {/* Featured Products/Categories Carousel Section */}
            {categories && categories.length > 0 ? (
              <div className="mt-8 border-t border-slate-100/50 pt-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xs sm:text-sm font-black text-emerald-600 uppercase tracking-widest">{t('featured_products_categories')}</span>
                    <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full hidden sm:inline-block">
                      {categories.length}
                    </span>
                    <div className="h-px w-8 sm:w-16 bg-slate-200" />
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Navigation Buttons */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollCategories('prev')}
                        aria-label="Previous"
                        className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600 text-slate-600 flex items-center justify-center transition-all shadow-sm active:scale-95 cursor-pointer"
                      >
                        {dir === 'rtl' ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCategories('next')}
                        aria-label="Next"
                        className="w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-600 text-slate-600 flex items-center justify-center transition-all shadow-sm active:scale-95 cursor-pointer"
                      >
                        {dir === 'rtl' ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                      </button>
                    </div>

                    <div className="h-4 w-px bg-slate-200 mx-1" />

                    <Link 
                      href="/categories" 
                      className="text-xs font-bold text-slate-500 hover:text-emerald-600 transition-colors flex items-center gap-1 shrink-0 px-2.5 py-1 rounded-lg hover:bg-emerald-50"
                    >
                      <span>{language === 'ar' ? 'عرض الكل' : 'View All'}</span>
                      <ChevronLeft size={14} className={language === 'en' ? 'rotate-180' : ''} />
                    </Link>
                  </div>
                </div>

                {/* Categories Slider */}
                <div
                  ref={categoryScrollRef}
                  onMouseEnter={() => setIsCatPaused(true)}
                  onMouseLeave={() => setIsCatPaused(false)}
                  onTouchStart={() => setIsCatPaused(true)}
                  onTouchEnd={() => setIsCatPaused(false)}
                  className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-2 px-0.5"
                >
                  {categories.map((cat: any, idx: number) => {
                    const title = language === 'en' ? (cat.nameEn || translate(cat.name)) : cat.name;
                    const href = `/categories/${getCategoryUrlParam(cat)}`;
                    const defaultCatImg = 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&q=80';
                    const img = cat.image || defaultCatImg;

                    return (
                      <motion.div
                        key={cat.id || idx}
                        whileHover={{ y: -4, scale: 1.03 }}
                        transition={{ duration: 0.2 }}
                        className="w-[135px] xs:w-[150px] sm:w-[170px] md:w-[185px] shrink-0 snap-start relative rounded-2xl overflow-hidden aspect-square group shadow-sm hover:shadow-xl hover:shadow-emerald-950/15 border border-slate-100 transition-all cursor-pointer bg-slate-900 select-none"
                      >
                        <Link href={href} className="relative flex flex-col items-center justify-end w-full h-full p-2.5 sm:p-3 group overflow-hidden">
                          <div className="absolute inset-0 w-full h-full">
                            <SafeImage 
                              src={img}
                              fill
                              loading={idx < 6 ? 'eager' : 'lazy'}
                              quality={80}
                              className="object-cover group-hover:scale-110 transition-transform duration-700"
                              sizes="(max-width: 640px) 140px, 180px"
                              alt={title}
                            />
                            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 via-black/35 to-transparent opacity-85 group-hover:opacity-95 transition-opacity duration-300" />
                          </div>

                          <div className="text-center relative z-10 mt-auto flex flex-col items-center w-full px-1">
                            <span className="block text-white text-[11px] sm:text-xs md:text-sm font-black tracking-wide line-clamp-1 mb-1 drop-shadow-md">
                              {title}
                            </span>
                            <div className="flex items-center gap-1">
                              <span className="inline-block px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] font-black uppercase text-white bg-emerald-600/90 backdrop-blur-sm border border-white/20 shadow-sm transition-all duration-300 group-hover:bg-emerald-500">
                                {language === 'ar' ? `${cat.count ?? 0} منتج` : `${cat.count ?? 0} Products`}
                              </span>
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ) : hero && (hero.prod1Id || hero.prod2Id || hero.prod3Id || hero.prod4Id || hero.prod1Image || hero.prod2Image || hero.prod3Image || hero.prod4Image) ? (
              <div className="mt-8 border-t border-slate-100/50 pt-8">
                <div className="flex items-center gap-3 mb-6">
                  <span className="text-xs font-black text-emerald-600 uppercase tracking-widest">{t('featured_products_categories')}</span>
                  <div className="h-px flex-1 bg-slate-100" />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                  {[
                    { id: hero.prod1Id, img: translate(hero.prod1Image), type: hero.prod1Type || 'product' },
                    { id: hero.prod2Id, img: translate(hero.prod2Image), type: hero.prod2Type || 'product' },
                    { id: hero.prod3Id, img: translate(hero.prod3Image), type: hero.prod3Type || 'product' },
                    { id: hero.prod4Id, img: translate(hero.prod4Image), type: hero.prod4Type || 'product' }
                  ].map((item, idx) => {
                    if (!item.id && !item.img) return null;
                    const linkedProduct = Boolean(item.id && item.type === 'product');
                    
                    let title = language === 'ar' ? 'عنصر مميز' : 'Featured Item';
                    let imageSrc = linkedProduct ? '/logo-header.jpg' : item.img || '/logo-header.jpg';
                    let href = '#';
                    
                    if (item.id) {
                      if (item.type === 'category') {
                        const catObj = categories.find(c => c.id === item.id);
                        if (catObj) {
                          title = language === 'en' ? (catObj.nameEn || translate(catObj.name)) : catObj.name;
                          imageSrc = item.img || catObj.image || imageSrc;
                          href = `/categories/${getCategoryUrlParam(catObj)}`;
                        }
                      } else {
                        const prodObj = allProducts.find(p => p.id === item.id);
                        if (prodObj) {
                          title = translate(prodObj.title);
                          imageSrc = productDisplayImages(prodObj)[0] || imageSrc;
                          href = `/product/${getProductUrlParam(prodObj)}`;
                        }
                      }
                    }
                    
                    return (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 * idx, duration: 0.5 }}
                        whileHover={{ y: -6, scale: 1.02 }}
                        className="relative rounded-3xl overflow-hidden aspect-square group shadow-sm hover:shadow-md border border-slate-100 transition-all cursor-pointer bg-slate-50"
                      >
                        <Link href={href} className="relative flex flex-col items-center justify-end w-full h-full p-4 gap-2 sm:gap-3 group overflow-hidden">
                          <div className="absolute inset-0 w-full h-full">
                            <SafeImage 
                              src={imageSrc}
                              fill
                              className={`${linkedProduct ? 'object-contain' : 'object-cover'} group-hover:scale-110 transition-transform duration-700`}
                              sizes="(max-width: 768px) 50vw, 25vw"
                              alt={title}
                            />
                            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-300" />
                          </div>

                          <div className="text-center relative z-10 mt-auto flex flex-col items-center">
                            {item.id && (
                              <span className="block text-white text-[11px] sm:text-sm font-black tracking-wide line-clamp-1 mb-1.5 drop-shadow-md">
                                {title}
                              </span>
                            )}
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase text-white bg-primary/80 backdrop-blur-sm border border-white/20 shadow-sm transition-all duration-300 group-hover:bg-primary">
                              {item.type === 'category' ? t('category') : t('product')}
                            </span>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {/* Newly Added Products Section */}
        <section className="py-10 sm:py-20 bg-white relative z-10">
          <div className="max-w-screen-xl mx-auto px-4" dir={dir}>
            
            <motion.div 
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="flex items-center justify-center gap-3 mb-14"
            >
              <div className="h-px flex-1 bg-slate-100" />
              <h2 className="flex items-center gap-2 text-2xl font-black text-slate-800 italic uppercase tracking-wider">{t('newly_added')}</h2>
              <div className="h-px flex-1 bg-slate-100" />
            </motion.div>

            {error ? (
              <div className="text-center py-16 bg-red-50/50 rounded-[2rem] border border-red-100 max-w-md mx-auto px-6 relative z-20">
                <div className="w-12 h-12 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 font-bold text-lg">!</div>
                <p className="text-red-700 font-bold text-sm mb-4 leading-relaxed">{error}</p>
                <button
                  onClick={loadData}
                  className="bg-primary text-white px-8 py-3 rounded-2xl text-xs font-bold hover:bg-primary/90 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-emerald-700/10 cursor-pointer"
                >
                  {t('retry')}
                </button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                {Array.from({ length: 5 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : (
              <div 
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6"
              >
                {products.map((p, idx) => (
                  <div key={p.id}>
                    <ProductCard {...p} priority={idx < 4} />
                  </div>
                ))}
              </div>
            )}

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="mt-20 text-center"
            >
              <Link href="/products" className="inline-flex items-center gap-2 px-12 py-4 bg-[#0f172a] text-white rounded-2xl font-black text-xs shadow-xl shadow-slate-900/10 hover:scale-105 transition-all">
                {t('view_all_products')}
                <svg className={`transition-transform duration-300 ${language === 'en' ? 'rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
              </Link>
            </motion.div>
          </div>
        </section>

        {/* Categories Product Rows Section */}
        <section className="py-10 sm:py-20 bg-slate-50/20 border-t border-slate-100/50 relative z-10">
          <div className="max-w-screen-xl mx-auto px-4" dir={dir}>
            
            <motion.div 
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="flex items-center justify-center gap-3 mb-14"
            >
              <div className="h-px flex-1 bg-slate-100" />
              <span className="flex items-center gap-2 text-2xl font-black text-slate-800 italic uppercase tracking-wider text-center">
                <h2 className="text-2xl font-black text-slate-800 italic uppercase tracking-wider text-center inline-block">{t('shop_by_category')}</h2>
              </span>
              <div className="h-px flex-1 bg-slate-100" />
            </motion.div>

            {error ? null : loading ? (
              <>
                <CategoryRowSkeleton />
                <CategoryRowSkeleton />
              </>
            ) : (
              categories.map((category) => {
                const categoryProducts = allProducts.filter(p => p.categoryId === category.id)
                return (
                  <CategoryProductRow 
                    key={category.id}
                    category={category}
                    products={categoryProducts}
                    language={language}
                    t={t}
                    translate={translate}
                    dir={dir}
                  />
                )
              })
            )}

          </div>
        </section>

        {/* Articles / Health Tips Section */}
        {articles.length > 0 && (
          <section className="py-12 sm:py-24 bg-white relative z-10 border-t border-slate-100/50">
            <div className="max-w-screen-xl mx-auto px-4" dir={dir}>
              
              <motion.div 
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6 }}
                className="flex items-center justify-center gap-3 mb-14"
              >
                <div className="h-px flex-1 bg-slate-100" />
                <h2 className="flex items-center gap-2 text-2xl font-black text-slate-800 italic uppercase tracking-wider">
                  {language === 'ar' ? 'نصائح طبية ومقالات تهمك' : 'Health Tips & Articles'}
                </h2>
                <div className="h-px flex-1 bg-slate-100" />
              </motion.div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {articles.map((post, idx) => {
                  const formattedDate = new Date(post.createdAt).toLocaleDateString(
                    language === 'ar' ? 'ar-EG' : 'en-US', 
                    { year: 'numeric', month: 'long', day: 'numeric' }
                  )
                  const postTitle = language === 'en' ? (post.titleEn || translate(post.title)) : post.title
                  const postContent = language === 'en' ? (post.contentEn || translate(post.content)) : post.content
                  const postExcerpt = postContent ? postContent.substring(0, 120) + '...' : ''
                  const postImage = post.image || '/logo-header.jpg'

                  return (
                    <motion.article 
                      key={post.id}
                      initial={{ opacity: 0, y: 30 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.1, duration: 0.5 }}
                      className="bg-white rounded-3xl overflow-hidden shadow-sm border border-[#e8f0ed] group hover:shadow-xl transition-all duration-500 flex flex-col h-full"
                    >
                      <div className="relative aspect-video overflow-hidden bg-emerald-50">
                        <Image 
                          src={postImage} 
                          fill
                          className="object-cover group-hover:scale-110 transition-transform duration-700" 
                          sizes="(max-width: 768px) 100vw, 33vw"
                          alt={postTitle} 
                        />
                        <div className={`absolute top-4 bg-primary text-white text-[10px] font-bold px-3 py-1 rounded-full ${language === 'ar' ? 'right-4' : 'left-4'}`}>
                          {language === 'ar' ? 'نصيحة طبية' : 'Health Tip'}
                        </div>
                      </div>
                      <div className={`p-6 flex flex-col flex-grow ${language === 'ar' ? 'text-right' : 'text-left'}`}>
                        <div className={`flex items-center gap-4 text-[10px] text-gray-400 font-bold mb-4 ${language === 'ar' ? 'justify-start' : 'justify-end'}`}>
                          <span className="flex items-center gap-1"><Clock size={12} /> {language === 'ar' ? '3 دقائق' : '3 mins'}</span>
                          <span className="flex items-center gap-1"><Calendar size={12} /> {formattedDate}</span>
                        </div>
                        <h3 className="text-lg font-black text-gray-800 mb-3 group-hover:text-primary transition-colors leading-tight line-clamp-2">
                          {postTitle}
                        </h3>
                        <p className="text-sm text-gray-500 line-clamp-3 mb-6 flex-grow">
                          {postExcerpt}
                        </p>
                        <Link 
                          href={`/health-tips/${post.id}`} 
                          className={`inline-flex items-center gap-2 text-primary text-xs font-black group/link w-fit mt-auto ${language === 'ar' ? 'flex-row' : 'flex-row-reverse'}`}
                        >
                          <span>{language === 'ar' ? 'اقرأ المزيد' : 'Read More'}</span>
                          <ChevronLeft size={16} className={`transition-transform ${language === 'ar' ? 'group-hover/link:-translate-x-1' : 'group-hover/link:translate-x-1 rotate-180'}`} />
                        </Link>
                      </div>
                    </motion.article>
                  )
                })}
              </div>

              <div className="mt-12 text-center">
                <Link href="/health-tips" className="inline-flex items-center gap-2 px-12 py-4 bg-[#0f172a] text-white rounded-2xl font-black text-xs shadow-xl shadow-slate-900/10 hover:scale-105 transition-all">
                  {language === 'ar' ? 'عرض كل المقالات' : 'View All Articles'}
                  <svg className={`transition-transform duration-300 ${language === 'en' ? 'rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                </Link>
              </div>

            </div>
          </section>
        )}

        {/* Interactive Features Cards Section */}
        <section className="py-10 sm:py-24 bg-slate-50/50 border-t border-slate-100/50 relative z-10">
          <div className="max-w-screen-xl mx-auto px-4" dir={dir}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((f, i) => (
                <motion.div 
                  key={i} 
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1, duration: 0.6 }}
                  whileHover={{ y: -8, scale: 1.02 }}
                  className="flex flex-col items-center text-center space-y-4 p-6 bg-white rounded-[2rem] shadow-sm border border-slate-100/60 transition-all hover:shadow-md cursor-default group"
                >
                  <div className="bg-[#2e7d5e]/5 p-4.5 rounded-2xl group-hover:bg-[#2e7d5e]/10 group-hover:scale-110 transition-all">{f.icon}</div>
                  <div>
                    <h4 className="font-black text-slate-800 text-sm md:text-base">{f.title}</h4>
                    <p className="text-[11px] text-slate-600 font-bold mt-1.5 leading-relaxed">{f.sub}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Detailed SEO Informational Content Section (>250 words) */}
        <section className="py-12 sm:py-24 bg-white border-t border-slate-100/50 relative z-10">
          <div className="max-w-screen-xl mx-auto px-4" dir={dir}>
            <div className="bg-slate-50/50 border border-slate-100 rounded-[2.5rem] p-6 sm:p-12 shadow-sm">
              <h2 className="text-xl sm:text-3xl font-black text-slate-800 mb-6 border-r-4 border-primary pr-4 leading-none">
                {language === 'ar' 
                  ? "ذا فيتا هوب: متجرك الموثوق لشراء المكملات الغذائية والفيتامينات في مصر" 
                  : "The VitaHub: Your Trusted Store for Dietary Supplements & Vitamins in Egypt"}
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-slate-600 text-xs sm:text-sm leading-relaxed font-bold">
                {language === 'ar' ? (
                  <>
                    <div className="space-y-4">
                      <p>
                        مرحبًا بك في <strong>ذا فيتا هوب (The VitaHub)</strong>، المتجر الإلكتروني الرائد والمتخصص في توفير <strong>مكملات غذائية</strong> و<strong>فيتامينات</strong> مستوردة وأصلية 100% في جمهورية مصر العربية. نحن نلتزم بتقديم منتجات عالية الجودة مستوردة مباشرة من أشهر العلامات التجارية العالمية لدعم نمط حياتك الصحي، وتعزيز حيويتك اليومية، والارتقاء بأدائك البدني ومساعدتك في رحلة <strong>الرشاقة والجمال</strong>.
                      </p>
                      <p>
                        إذا كنت من عشاق ممارسة الرياضة والرشاقة وتبحث عن أفضل <strong>بروتينات مصر</strong>، فإننا نوفر لك باقة واسعة من مساحيق البروتين مثل الواي بروتين (Whey Protein)، والكازين، والأحماض الأمينية متفرعة السلسلة (BCAAs) التي تسهم بفعالية في البناء العضلي وتسرع من عملية الاستشفاء بعد التمارين الرياضية. بالإضافة إلى ذلك، نقدم تشكيلة مميزة من <strong>مكملات جيم</strong> تشمل منتجات الطاقة لما قبل التمرين (Pre-workout) والكرياتين النقي لمساعدتك على التفوق وتحقيق أقصى استفادة من حصتك التدريبية.
                      </p>
                    </div>
                    <div className="space-y-4">
                      <p>
                        نحن في ذا فيتا هوب لا نركز فقط على اللياقة البدنية والرياضة، بل نضع الصحة الوقائية لجميع أفراد عائلتك في مقدمة أولوياتنا. لذا نوفر لك مكملات <strong>أوميجا 3</strong> المركزة وعالية النقاء المستخلصة من زيت السمك النقي لدعم صحة القلب، الأوعية الدموية، والمفاصل، بجانب تحسين الذاكرة والتركيز والقدرات العقلية. كما نهتم بنقص الفيتامينات الشائع من خلال توفير مكملات <strong>فيتامين د</strong> (Vitamin D3) بتركيزات مختلفة لدعم امتصاص الكالسيوم، وتقوية العظام والأسنان، وتقوية الجهاز المناعي لمواجهة مختلف الأمراض بفعالية.
                      </p>
                      <p>
                        لماذا تختار الشراء من ذا فيتا هوب؟ جميع المنتجات المعروضة لدينا تخضع للفحص والتوثيق، ويتم الاحتفاظ بها في مستودعاتنا المجهزة بالكامل بأنظمة تبريد ذكية للحفاظ على فاعليتها الغذائية والطبية الكاملة. نوفر شحنًا آمنًا وسريعًا مباشرة لباب منزلك مع إتاحة خيار فحص محتويات الشحنة بالكامل والتحقق من الباتش نمبر (Batch Number) قبل إتمام الدفع، لضمان رضاك وثقتك المطلقة في خدمتنا.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-4">
                      <p>
                        Welcome to <strong>The VitaHub</strong>, the premier online destination for 100% authentic, imported <strong>dietary supplements</strong> and <strong>vitamins</strong> in Egypt. We are committed to providing premium health and wellness products sourced directly from world-class global brands to support your active lifestyle, boost your daily vitality, and elevate your overall well-being and beauty goals.
                      </p>
                      <p>
                        For fitness enthusiasts looking for top-tier <strong>proteins in Egypt</strong>, we offer a comprehensive collection of Whey Protein, Casein, and essential amino acids (BCAAs) key to muscle building and faster recovery after intense workouts. Our robust collection of <strong>gym supplements</strong> includes premium pre-workouts, pure creatine, and post-workout formulas designed to help you exceed your fitness boundaries.
                      </p>
                    </div>
                    <div className="space-y-4">
                      <p>
                        Beyond athletic performance, we prioritize preventive health for you and your family. We offer high-potency <strong>Omega 3</strong> fish oils that support cardiovascular health, joint flexibility, and cognitive functions. We also specialize in combating vitamin deficiencies by stocking premium <strong>Vitamin D</strong> (Vitamin D3) formulas crucial for calcium absorption, bone strength, and strong immune defense.
                      </p>
                      <p>
                        Why shop at The VitaHub? All our products are stored in advanced, temperature-controlled warehouses to preserve their full potency and medical efficacy. We provide fast shipping across Egypt, allowing you to inspect the packaging and verify the batch numbers before making a payment, guaranteeing 100% satisfaction and complete security.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

      </main>
      <Footer />
    </>
  )
}

interface CategoryProductRowProps {
  category: any
  products: any[]
  language: string
  t: any
  translate: any
  dir: string
}

function CategoryProductRow({ category, products, language, t, translate, dir }: CategoryProductRowProps) {
  const rowRef = useRef<HTMLDivElement>(null)

  const handleScroll = (direction: 'left' | 'right') => {
    if (rowRef.current) {
      const scrollAmount = 320
      const finalAmount = direction === 'left' ? -scrollAmount : scrollAmount
      rowRef.current.scrollBy({
        left: finalAmount,
        behavior: 'smooth'
      })
    }
  }

  const categoryName = language === 'en' && category.nameEn ? category.nameEn : translate(category.name)

  if (products.length === 0) return null

  return (
    <div className="mb-14 relative group/row [content-visibility:auto] [contain-intrinsic-size:0_460px]">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h3 className="text-lg sm:text-2xl font-black text-slate-800 border-r-4 border-primary pr-3 leading-none">
            {categoryName}
          </h3>
          <span className="bg-primary/10 text-primary text-[10px] sm:text-xs font-black px-2.5 py-0.5 rounded-full">
            {language === 'ar' ? `${category.count ?? products.length} منتج` : `${category.count ?? products.length} Products`}
          </span>
        </div>
        <Link 
          href={`/categories/${getCategoryUrlParam(category)}`} 
          className="text-xs font-black text-primary hover:text-[#235f47] transition-colors flex items-center gap-1"
        >
          {t('view_all_category')}
          <ChevronLeft className={`w-4 h-4 transition-transform duration-300 ${dir === 'ltr' ? 'rotate-180' : ''}`} />
        </Link>
      </div>

      {/* Row Wrapper with scroll buttons */}
      <div className="relative px-2">
        {/* Left Arrow Button */}
        <button
          onClick={() => handleScroll('left')}
          className="absolute -left-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-white/95 border border-slate-100 rounded-full shadow-md flex items-center justify-center text-slate-600 hover:text-primary hover:bg-slate-50 transition-all opacity-0 group-hover/row:opacity-100 hidden md:flex cursor-pointer"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Right Arrow Button */}
        <button
          onClick={() => handleScroll('right')}
          className="absolute -right-2 top-1/2 -translate-y-1/2 z-20 w-10 h-10 bg-white/95 border border-slate-100 rounded-full shadow-md flex items-center justify-center text-slate-600 hover:text-primary hover:bg-slate-50 transition-all opacity-0 group-hover/row:opacity-100 hidden md:flex cursor-pointer"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Products Flex Container */}
        <div
          ref={rowRef}
          className="flex gap-4 sm:gap-6 overflow-x-auto no-scrollbar scroll-smooth py-4 px-2 -mx-2"
          style={{ scrollbarWidth: 'none' }}
        >
          {products.slice(0, 8).map((p) => (
            <div key={p.id} className="w-[180px] xs:w-[220px] sm:w-[240px] flex-shrink-0">
              <ProductCard {...p} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function CategoryRowSkeleton() {
  return (
    <div className="mb-14">
      <div className="flex items-center justify-between mb-6">
        <div className="h-6 bg-slate-200 animate-pulse rounded-md w-48" />
        <div className="h-4 bg-slate-200 animate-pulse rounded-md w-16" />
      </div>
      <div className="flex gap-4 overflow-x-hidden py-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="w-[180px] xs:w-[220px] sm:w-[240px] flex-shrink-0 bg-white rounded-2xl overflow-hidden p-3 space-y-3 border border-[#e8f0ed]">
            <div className="aspect-square bg-slate-100 animate-pulse rounded-xl" />
            <div className="space-y-2">
              <div className="h-3.5 bg-slate-100 animate-pulse rounded-md w-full" />
              <div className="h-3 bg-slate-100 animate-pulse rounded-md w-2/3" />
            </div>
            <div className="h-9 bg-slate-100 animate-pulse rounded-xl w-full" />
          </div>
        ))}
      </div>
    </div>
  )
}

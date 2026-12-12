"use client"

import React from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Image from 'next/image'
import { Calendar, Clock, ChevronLeft } from 'lucide-react'
import Link from '@/components/LocalizedLink'
import { useLanguage } from '@/context/LanguageContext'

interface HealthTipsPageClientProps {
  initialTips?: any[]
}

export default function HealthTipsPageClient({ initialTips = [] }: HealthTipsPageClientProps) {
  const { t, dir, language, translate } = useLanguage()
  const [posts, setPosts] = React.useState<any[]>(() => {
    return initialTips.map((tip: any) => ({
      id: tip.id,
      title: language === 'en' ? (tip.titleEn || tip.title) : tip.title,
      image: tip.image || '/logo-header.jpg',
      category: language === 'ar' ? 'نصيحة طبية' : 'Health Tip',
      readTime: language === 'ar' ? '3 دقائق' : '3 mins',
      date: new Date(tip.createdAt).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      excerpt: language === 'en' 
        ? (tip.contentEn ? tip.contentEn.substring(0, 120) + '...' : tip.content ? tip.content.substring(0, 120) + '...' : '') 
        : (tip.content ? tip.content.substring(0, 120) + '...' : '')
    }))
  })

  const [loading, setLoading] = React.useState(false)
  const [searchQuery, setSearchQuery] = React.useState('')

  const filteredPosts = React.useMemo(() => {
    if (!searchQuery.trim()) return posts
    const q = searchQuery.trim().toLowerCase()
    return posts.filter(p => p.title?.toLowerCase().includes(q) || p.excerpt?.toLowerCase().includes(q))
  }, [posts, searchQuery])

  const fetchTips = () => {
    setLoading(true)
    const BACKEND_API = process.env.NEXT_PUBLIC_API_URL || 'https://api.the-vitahub.com'
    fetch(BACKEND_API + '/api/medical-tips')
      .then(res => res.json())
      .then(data => {
        const formatted = data.map((tip: any) => ({
          id: tip.id,
          title: language === 'en' ? (tip.titleEn || tip.title) : tip.title,
          image: tip.image || '/logo-header.jpg',
          category: language === 'ar' ? 'نصيحة طبية' : 'Health Tip',
          readTime: language === 'ar' ? '3 دقائق' : '3 mins',
          date: new Date(tip.createdAt).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
          excerpt: language === 'en' 
            ? (tip.contentEn ? tip.contentEn.substring(0, 120) + '...' : tip.content ? tip.content.substring(0, 120) + '...' : '') 
            : (tip.content ? tip.content.substring(0, 120) + '...' : '')
        }))
        setPosts(formatted)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error loading articles:', err)
        setLoading(false)
      })
  }

  React.useEffect(() => {
    if (initialTips.length === 0) {
      queueMicrotask(() => fetchTips())
    } else {
      // Re-format according to active language state change
      const formatted = initialTips.map((tip: any) => ({
        id: tip.id,
        title: language === 'en' ? (tip.titleEn || tip.title) : tip.title,
        image: tip.image || '/logo-header.jpg',
        category: language === 'ar' ? 'نصيحة طبية' : 'Health Tip',
        readTime: language === 'ar' ? '3 دقائق' : '3 mins',
        date: new Date(tip.createdAt).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
        excerpt: language === 'en' 
          ? (tip.contentEn ? tip.contentEn.substring(0, 120) + '...' : tip.content ? tip.content.substring(0, 120) + '...' : '') 
          : (tip.content ? tip.content.substring(0, 120) + '...' : '')
      }))
      queueMicrotask(() => setPosts(formatted))
    }
  }, [language, initialTips])

  const isRtl = language === 'ar'

  return (
    <>
      <Header />
      <main className="min-h-screen pb-20 md:pb-0" style={{ background: '#f7fbf9' }}>
        
        {/* Page Header */}
        <section className="bg-white py-12 border-b" style={{ borderColor: '#e8f0ed' }}>
          <div className="max-w-screen-xl mx-auto px-4 text-center">
             <div className="flex items-center justify-center gap-3 mb-2">
                <div className="h-px w-16 bg-gray-300" />
                <span style={{ color: '#2e7d5e' }}>◆</span>
                <h1 className="text-3xl font-black text-gray-800">{t('tips_badge')}</h1>
                <span style={{ color: '#2e7d5e' }}>◆</span>
                <div className="h-px w-16 bg-gray-300" />
              </div>
            <p className="text-gray-500 max-w-2xl mx-auto">
              {language === 'ar' 
                ? 'نصائح صحية، معلومات عن المنتجات، وكل ما يهم صحتك ونشاطك البدني من خبراء The VitaHub' 
                : 'Health tips, product information, and everything about your health and physical fitness from The VitaHub experts'}
            </p>
          </div>
        </section>

        {/* Main Content Grid */}
        <section className="py-12">
          <div className="max-w-screen-xl mx-auto px-4" dir={dir}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              
              {/* Articles Grid (8 cols) */}
              <div className="lg:col-span-8">
                {loading ? (
                  <div className="flex justify-center py-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {filteredPosts.length === 0 ? (
                      <div className="col-span-full py-10 text-center text-gray-500 font-bold">
                        {language === 'ar' ? 'لا توجد نتائج مطابقة للبحث.' : 'No matching results found.'}
                      </div>
                    ) : (
                      filteredPosts.map((post) => (
                        <article key={post.id} className="bg-white rounded-3xl overflow-hidden shadow-sm border border-[#e8f0ed] group hover:shadow-xl transition-all duration-500">
                        <div className="relative aspect-video overflow-hidden">
                          <Image src={post.image} fill className="object-cover group-hover:scale-110 transition-transform duration-700" sizes="(max-width: 768px) 100vw, 33vw" alt={translate(post.title)} />
                          <div className={`absolute top-4 bg-primary text-white text-[10px] font-bold px-3 py-1 rounded-full ${isRtl ? 'right-4' : 'left-4'}`}>{post.category}</div>
                        </div>
                        <div className={`p-6 ${isRtl ? 'text-right' : 'text-left'}`}>
                          <div className={`flex items-center gap-4 text-[10px] text-gray-400 font-bold mb-4 ${isRtl ? 'justify-start' : 'justify-end'}`}>
                            <span className="flex items-center gap-1"><Clock size={12} /> {post.readTime}</span>
                            <span className="flex items-center gap-1"><Calendar size={12} /> {post.date}</span>
                          </div>
                          <h2 className="text-lg font-black text-gray-800 mb-3 group-hover:text-primary transition-colors leading-tight">
                            {translate(post.title)}
                          </h2>
                          <p className="text-sm text-gray-500 line-clamp-2 mb-6">
                            {translate(post.excerpt)}
                          </p>
                          <Link href={`/health-tips/${post.id}`} className={`inline-flex items-center gap-2 text-primary text-xs font-black group/link ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}>
                            <span>{language === 'ar' ? 'اقرأ المزيد' : 'Read More'}</span>
                            <ChevronLeft size={16} className={`transition-transform ${isRtl ? 'group-hover/link:-translate-x-1' : 'group-hover/link:translate-x-1 rotate-180'}`} />
                          </Link>
                        </div>
                      </article>
                    )))}
                  </div>
                )}
              </div>

              {/* Sidebar (4 cols) */}
              <aside className="lg:col-span-4 space-y-8">
                {/* Search */}
                <div className="bg-white p-6 rounded-3xl border border-[#e8f0ed]">
                  <h2 className={`text-sm font-black text-gray-800 mb-4 border-primary ${isRtl ? 'border-r-4 pr-3 text-right' : 'border-l-4 pl-3 text-left'}`}>
                    {language === 'ar' ? 'ابحث في المدونة' : 'Search the Blog'}
                  </h2>
                  <div className="relative">
                    <input 
                      type="text" 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t('tips_search')} 
                      className={`w-full bg-[#f0f7f4] border-none rounded-2xl px-5 py-3 text-sm focus:ring-2 focus:ring-primary/20 transition-all ${isRtl ? 'text-right' : 'text-left'}`} 
                    />
                  </div>
                </div>

                {/* Popular Posts */}
                <div className="bg-white p-6 rounded-3xl border border-[#e8f0ed]">
                  <h2 className={`text-sm font-black text-gray-800 mb-6 border-primary ${isRtl ? 'border-r-4 pr-3 text-right' : 'border-l-4 pl-3 text-left'}`}>
                    {language === 'ar' ? 'المقالات الشائعة' : 'Popular Articles'}
                  </h2>
                  <div className="space-y-6">
                    {posts.slice(0, 3).map((post) => (
                      <Link
                        key={post.id}
                        href={`/health-tips/${post.id}`}
                        className={`flex gap-4 group ${isRtl ? 'flex-row' : 'flex-row-reverse'}`}
                      >
                        <div className="w-20 h-20 rounded-2xl overflow-hidden flex-shrink-0 relative">
                          <Image src={post.image} fill className="object-cover group-hover:scale-110 transition-transform" sizes="80px" alt={translate(post.title)} />
                        </div>
                        <div className={`flex-1 min-w-0 ${isRtl ? 'text-right' : 'text-left'}`}>
                          <h3 className="text-xs font-black text-gray-800 group-hover:text-primary transition-colors line-clamp-2">{translate(post.title)}</h3>
                          <span className="text-[10px] text-gray-400 font-bold mt-2 block">{post.date}</span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </aside>

            </div>
          </div>
        </section>

      </main>
      <Footer />
    </>
  )
}

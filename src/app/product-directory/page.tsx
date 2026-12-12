import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { getCatalog } from '@/lib/catalog-index'
import { getProductUrlParam } from '@/lib/slug'
import { publicPageMetadata } from '@/lib/site-metadata'
import { getServerSiteUrl } from '@/lib/seo'

type Props = { searchParams: Promise<{ lang?: string }> }

export async function generateMetadata({ searchParams }: Props) {
  const isEn = (await searchParams).lang === 'en'
  return publicPageMetadata({
    path: '/product-directory',
    isEn,
    siteUrl: await getServerSiteUrl(),
    title: isEn ? 'Supplement and vitamin directory' : 'دليل المكملات الغذائية والفيتامينات',
    description: isEn
      ? 'Find a supplement by name and open its product page to check pack size, details and price in Egypt.'
      : 'تصفح منتجات المتجر بالترتيب الأبجدي، وافتح صفحة كل منتج لمعرفة تفاصيل العبوة والسعر في مصر.',
  })
}

export default async function Directory({ searchParams }: Props) {
  const [params, products] = await Promise.all([searchParams, getCatalog()])
  const isEn = params.lang === 'en'
  const collator = new Intl.Collator(isEn ? 'en' : 'ar', { numeric: true })
  const entries = products.map(p => ({
    id: p.id,
    name: (isEn && p.titleEn) || p.title || p.titleEn || p.id,
    href: `/product/${getProductUrlParam(p)}${isEn ? '?lang=en' : ''}`,
  })).sort((a, b) => collator.compare(a.name, b.name))
  const groups = new Map<string, typeof entries>()
  for (const entry of entries) {
    const letter = entry.name.trim().charAt(0).toUpperCase().replace(/[أإآ]/, 'ا').replace(/[0-9]/, '0–9')
    if (!groups.has(letter)) groups.set(letter, [])
    groups.get(letter)!.push(entry)
  }
  return (
    <>
      <Header />
      <main id="main-content" className="mx-auto w-full max-w-screen-xl px-5 py-10 text-slate-800">
        <h1 className="text-3xl font-black">{isEn ? 'Product directory' : 'دليل المنتجات'}</h1>
        <p className="mt-3 text-slate-600">{isEn ? `${entries.length} products by name` : `${entries.length} منتج بالترتيب الأبجدي`}</p>
        <nav aria-label={isEn ? 'Jump to letter' : 'انتقل إلى حرف'} className="my-6 flex flex-wrap gap-2">
          {[...groups.keys()].map(letter => (
            <a key={letter} href={`#letter-${letter}`} className="rounded-lg bg-emerald-50 px-4 py-2 font-bold text-emerald-800">{letter}</a>
          ))}
        </nav>
        {[...groups].map(([letter, items]) => (
          <section key={letter} id={`letter-${letter}`} className="scroll-mt-28 border-t py-6">
            <h2 className="mb-3 text-2xl font-black text-emerald-800">{letter}</h2>
            <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
              {items.map(entry => (
                <li key={entry.id}><a href={entry.href} className="hover:text-emerald-800 hover:underline">{entry.name}</a></li>
              ))}
            </ul>
          </section>
        ))}
      </main>
      <Footer />
    </>
  )
}

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..');

function loadTsModule(relativePath, mocks = {}) {
  const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const context = vm.createContext({
    exports: {},
    URL,
    process: { env: {} },
    require: (id) => {
      if (id in mocks) return mocks[id];
      throw new Error(`Unexpected require: ${id}`);
    },
  });
  vm.runInContext(compiled, context);
  return context.exports;
}

test('splitSeoKeywords handles both Arabic and English commas and deduplicates', () => {
  const { splitSeoKeywords } = loadTsModule('src/lib/seo.ts');
  const keywords = Array.from(splitSeoKeywords('فيتامين د، أوميجا 3, فيتامين د', 'Vitamin D, omega 3, Vitamin D'));
  assert.deepEqual(keywords, ['فيتامين د', 'أوميجا 3', 'Vitamin D', 'omega 3']);
});

test('resolveBrandLabel ignores literal Other brand placeholder', () => {
  const { resolveBrandLabel } = loadTsModule('src/lib/seo.ts');
  assert.equal(resolveBrandLabel({ name: 'Other', nameEn: 'Other' }, false), 'The VitaHub');
  assert.equal(resolveBrandLabel({ name: 'NOW Foods', nameEn: 'NOW Foods' }, true), 'NOW Foods');
  assert.equal(resolveBrandLabel(null, false), 'The VitaHub');
});

test('safeDecodeParam returns original string on malformed URI sequences', () => {
  const { safeDecodeParam } = loadTsModule('src/lib/seo.ts');
  assert.equal(safeDecodeParam('%D9%81%D9%8A%D8%AA%D8%A7%D9%85%D9%8A%D9%86'), 'فيتامين');
  assert.equal(safeDecodeParam('bad-%E0%A4%A-slug'), 'bad-%E0%A4%A-slug');
});

test('publicPageMetadata omits canonical alternates on 404 when includeCanonical is false', () => {
  const { publicPageMetadata } = loadTsModule('src/lib/site-metadata.ts');
  const notFoundMeta = publicPageMetadata({
    title: 'Product Not Found',
    description: 'Unavailable',
    path: '/product/missing',
    isEn: true,
    noindex: true,
    includeHreflang: false,
    includeCanonical: false,
  });
  assert.equal(notFoundMeta.alternates, undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(notFoundMeta.robots)), { index: false, follow: true });
});

test('productImageAlt avoids leaking Arabic alt text onto English pages and strips comma-joined main images', () => {
  const { productImageAlt, productDisplayImages, productCatalogImages } = loadTsModule('src/lib/product-images.ts');
  const item = {
    id: 'prod-1',
    title: 'فيتامين سي',
    titleEn: 'Vitamin C 1000 mg',
    imageAlt: 'عبوة فيتامين سي الأصلية',
    image: '/uploads/a.avif,/uploads/b.avif',
    images: '',
  };
  assert.equal(productImageAlt(item, 'Vitamin C 1000 mg', 'en'), 'Vitamin C 1000 mg');
  assert.equal(productImageAlt(item, 'فيتامين سي', 'ar'), 'عبوة فيتامين سي الأصلية');
  assert.deepEqual(
    Array.from(productDisplayImages({ image: '/uploads/a.avif,/uploads/b.avif', images: '' })),
    ['/uploads/a.avif']
  );
  assert.deepEqual(
    Array.from(productCatalogImages(item)),
    ['/api/catalog/image/prod-1.jpg?format=square-v2']
  );
});

test('product page JSON-LD includes shippingDetails and returnFees and avoids Other brand', () => {
  const pageSource = fs.readFileSync(path.join(root, 'src/app/product/[id]/page.tsx'), 'utf8');
  assert.match(pageSource, /"returnFees": "https:\/\/schema\.org\/FreeReturn"/);
  assert.match(pageSource, /"shippingDetails":\s*\{/);
  assert.match(pageSource, /"@type": "OfferShippingDetails"/);
  assert.match(pageSource, /resolveBrandLabel\(product\.brand,\s*isEn\)/);
  assert.match(pageSource, /splitSeoKeywords\(product\.seoKeywords,\s*product\.seoKeywordsEn\)/);
  assert.match(pageSource, /includeCanonical:\s*false/);
});

test('products page handles dead category filters with 404 and propagates backend errors instead of empty skeletons', () => {
  const productsPage = fs.readFileSync(path.join(root, 'src/app/products/page.tsx'), 'utf8');
  assert.match(productsPage, /if \(!prodRes\.ok\)/);
  assert.match(productsPage, /throw new Error\(/);
  assert.match(productsPage, /categoryExists/);
  assert.match(productsPage, /notFound\(\)/);
});

test('robots disallows /api/og/ via /api/ and sitemap includes bilingual shipping and returns', () => {
  const robotsSource = fs.readFileSync(path.join(root, 'src/app/robots.ts'), 'utf8');
  const sitemapSource = fs.readFileSync(path.join(root, 'src/app/sitemap.ts'), 'utf8');
  assert.doesNotMatch(robotsSource, /'\/api\/og\/'/);
  assert.match(sitemapSource, /'\/shipping',\s*'\/returns'/);
});

test('seo-auditor hasSeoProblems ignores clean excellent items with low hints and selects actual problem items', () => {
  const { hasSeoProblems } = loadTsModule('src/app/admin/seo-auditor/types.ts');
  assert.equal(
    hasSeoProblems({
      score: 95,
      statusTier: 'excellent',
      issues: [{ code: 'incomplete_structured_data', severity: 'low', area: 'Structured Data', penalty: 3, message: 'FAQ' }],
    }),
    false
  );
  assert.equal(
    hasSeoProblems({
      score: 78,
      statusTier: 'needs_improvement',
      issues: [{ code: 'weak_content', severity: 'high', area: 'ضعف المحتوى', penalty: 10, message: 'Short desc' }],
    }),
    true
  );
  assert.equal(
    hasSeoProblems({
      score: 88,
      statusTier: 'excellent',
      issues: [{ code: 'mismatch_origin_country', severity: 'critical', area: 'تضارب', penalty: 18, message: 'GMP Egypt' }],
    }),
    true
  );
});

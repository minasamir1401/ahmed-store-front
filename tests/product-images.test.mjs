import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import ts from 'typescript';

const context = vm.createContext({ exports: {}, URL });
vm.runInContext(ts.transpileModule(fs.readFileSync(new URL('../src/lib/product-images.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, context);
const { productDisplayImages, productCatalogImages, savedProductImagePreview, absoluteProductImageUrl, isFramedProductImage } = context.exports;
const product = { id: 'product-a', image: 'http://remote.example/front.png', images: '["https://remote.example/back.avif","/uploads/جانب.jpg"]', updatedAt: '2026-10-24T00:00:00Z' };

test('saved product main and gallery images use first-party JPEG URLs, including legacy galleries', () => {
  for (const images of [product.images, JSON.parse(product.images), 'https://remote.example/back.avif,/uploads/جانب.jpg']) {
    const urls = Array.from(productDisplayImages({ ...product, images }));
    assert.deepEqual(urls.map(url => url.split('?')[0]), [
      '/api/catalog/image/product-a.jpg',
      '/api/catalog/image/product-a/gallery/0.jpg',
      '/api/catalog/image/product-a/gallery/1.jpg',
    ]);
    assert.ok(urls.every(url => new URL(url, 'https://store.example').searchParams.get('v') === String(Date.parse(product.updatedAt))));
    assert.ok(urls.every(url => new URL(url, 'https://store.example').searchParams.get('format') === 'square-v2'));
  }
});

test('editor previews saved images but preserves unsaved replacements and gallery reordering', () => {
  assert.equal(savedProductImagePreview(product, product.image), productDisplayImages(product)[0]);
  assert.equal(savedProductImagePreview(product, '/uploads/جانب.jpg'), productDisplayImages(product)[2]);
  for (const source of ['/uploads/new.jpg', 'https://other.example/replacement.png', '']) {
    assert.equal(savedProductImagePreview(product, source), source);
  }
  assert.equal(savedProductImagePreview(null, '/uploads/new.jpg'), '/uploads/new.jpg');
});

test('products without a main image retain the first gallery image and distinct product identities', () => {
  const urls = Array.from(productDisplayImages({ ...product, image: '' }));
  assert.match(urls[0], /product-a\/gallery\/0\.jpg/);
  assert.equal(savedProductImagePreview({ ...product, image: '' }, '/uploads/جانب.jpg'), urls[1]);
  assert.ok(productDisplayImages({ ...product, id: 'product-b' }).every(url => url.includes('/product-b')));
  assert.deepEqual(Array.from(productDisplayImages({ image: '/uploads/new.jpg' })), ['/uploads/new.jpg']);
});

test('SEO image URLs preserve revision queries and encoded filenames without double encoding', () => {
  const source = productDisplayImages(product)[0];
  assert.equal(absoluteProductImageUrl(source, 'https://store.example'), `https://store.example${source}`);
  assert.equal(absoluteProductImageUrl('/uploads/front%20image.jpg?v=123', 'https://store.example'), 'https://store.example/uploads/front%20image.jpg?v=123');
  assert.equal(absoluteProductImageUrl('/uploads/front image.jpg', 'https://store.example'), 'https://store.example/uploads/front%20image.jpg');
  assert.equal(absoluteProductImageUrl('javascript:alert(1)', 'https://store.example'), '');
});

test('saved merged files display directly in mixed galleries without changing the original gallery order', () => {
  const front = `/uploads/product-frames/v2-${'a'.repeat(64)}.jpg`;
  const side = `/uploads/product-frames/v3-${'b'.repeat(64)}.jpg`;
  const webpFront = `/uploads/product-frames/v3-${'c'.repeat(64)}.webp`;
  const webpSide = `/uploads/product-frames/v2-${'d'.repeat(64)}.webp`;
  const partial = { ...product, image: front, images: JSON.stringify(['/uploads/old-back.jpg', side, webpSide]) };
  const urls = Array.from(productDisplayImages(partial));
  assert.equal(urls[0], front);
  assert.match(urls[1], /^\/api\/catalog\/image\/product-a\/gallery\/0\.jpg\?/);
  assert.equal(urls[2], side);
  assert.equal(urls[3], webpSide);
  assert.equal(savedProductImagePreview(partial, side), side);
  assert.equal(savedProductImagePreview(partial, webpSide), webpSide);
  assert.equal(productDisplayImages({ ...product, image: webpFront, images: '' })[0], webpFront);
});

test('catalog metadata images resolve only to the primary 1024px JPEG endpoint even when framed files are WebP', () => {
  const webpFront = `/uploads/product-frames/v3-${'c'.repeat(64)}.webp`;
  const webpBack = `/uploads/product-frames/v3-${'d'.repeat(64)}.webp`;
  const framedProduct = {
    id: 'prod-webp-1',
    image: webpFront,
    images: JSON.stringify([webpFront, webpBack, webpBack]),
    updatedAt: '2026-12-06T20:20:27.294Z',
  };
  const urls = Array.from(productCatalogImages(framedProduct));
  assert.deepEqual(urls, [
    `/api/catalog/image/prod-webp-1.jpg?format=square-v2&v=${Date.parse(framedProduct.updatedAt)}`,
  ]);
});

test('isFramedProductImage and display helpers recognize v4 framed images', () => {
  const v4Img = `/uploads/product-frames/v4-${'e'.repeat(64)}.jpg`;
  const v4Webp = `/uploads/product-frames/v4-${'f'.repeat(64)}.webp`;
  assert.equal(isFramedProductImage(v4Img), true);
  assert.equal(isFramedProductImage(v4Webp), true);
  assert.equal(productDisplayImages({ id: 'prod-v4', image: v4Img, images: '' })[0], v4Img);
});

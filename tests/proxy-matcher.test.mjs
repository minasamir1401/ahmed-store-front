import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const { getPathMatch } = require('next/dist/shared/lib/router/utils/path-match');

class MockNextResponse {
  constructor(init) {
    this.init = init;
  }
  static next(init) {
    return new MockNextResponse(init);
  }
}

const compiled = ts.transpileModule(fs.readFileSync(new URL('../src/proxy.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

const context = vm.createContext({
  exports: {},
  Headers,
  require: (id) => {
    if (id === 'next/server') return { NextRequest: class {}, NextResponse: MockNextResponse };
    throw new Error(`Unexpected require: ${id}`);
  },
});
vm.runInContext(compiled, context);
const { proxy, config } = context.exports;

test('proxy matcher skips API, uploads, feeds, and sitemaps while matching store pages', () => {
  const match = getPathMatch(config.matcher[0]);

  for (const excluded of [
    '/api/analytics-events',
    '/api/orders',
    '/api/admin/import-excel',
    '/uploads/product-frames/v3-test.webp',
    '/facebook-feed.xml',
    '/facebook-feed.csv',
    '/facebook-catalog.xml',
    '/catalog-feed.xml',
    '/sitemap.xml',
    '/robots.txt',
    '/favicon.ico',
  ]) {
    assert.equal(Boolean(match(excluded)), false, `Expected ${excluded} to be excluded`);
  }

  for (const included of ['/', '/products', '/product/123', '/checkout', '/admin', '/api-guide']) {
    assert.notEqual(Boolean(match(included)), false, `Expected ${included} to match`);
  }
});

test('proxy forwards x-lang header from query parameter or defaults to ar', () => {
  const defaultRes = proxy({
    nextUrl: new URL('https://the-vitahub.com/products'),
    headers: new Headers(),
  });
  assert.equal(defaultRes.init.request.headers.get('x-lang'), 'ar');

  const enRes = proxy({
    nextUrl: new URL('https://the-vitahub.com/products?lang=en'),
    headers: new Headers(),
  });
  assert.equal(enRes.init.request.headers.get('x-lang'), 'en');
});

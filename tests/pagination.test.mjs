import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const LucideReact = require('lucide-react');

function transpile(relativePath, jsx = false) {
  return ts.transpileModule(fs.readFileSync(new URL(relativePath, import.meta.url), 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: jsx ? ts.JsxEmit.React : ts.JsxEmit.None,
      esModuleInterop: true,
    },
  }).outputText;
}

const paginationLibContext = vm.createContext({ exports: {} });
vm.runInContext(transpile('../src/lib/pagination.ts'), paginationLibContext);
const { buildPageRows, PAGES_PER_ROW } = paginationLibContext.exports;

const paginationComponentContext = vm.createContext({
  exports: {},
  require: (id) => {
    if (id === 'react') return React;
    if (id === 'lucide-react') return LucideReact;
    if (id === '@/lib/pagination') return paginationLibContext.exports;
    throw new Error(`Unexpected require in Pagination test: ${id}`);
  },
});
vm.runInContext(transpile('../src/components/Pagination.tsx', true), paginationComponentContext);
const Pagination = paginationComponentContext.exports.default;

const toPlain = (value) => JSON.parse(JSON.stringify(value));

test('buildPageRows chunks pages into rows of 10 by default', () => {
  assert.equal(PAGES_PER_ROW, 10);
  assert.deepEqual(toPlain(buildPageRows(0)), []);
  assert.deepEqual(toPlain(buildPageRows(1)), []);
  assert.deepEqual(toPlain(buildPageRows(NaN)), []);
  assert.deepEqual(toPlain(buildPageRows(4)), [[1, 2, 3, 4]]);
  assert.deepEqual(toPlain(buildPageRows(10)), [[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]]);
  assert.deepEqual(toPlain(buildPageRows(17)), [
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [11, 12, 13, 14, 15, 16, 17],
  ]);
  assert.deepEqual(toPlain(buildPageRows(21)), [
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
    [21],
  ]);
});

test('Pagination renders 10 buttons on row 1, 7 on row 2, and separate RTL controls', () => {
  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(Pagination, {
      currentPage: 1,
      totalPages: 17,
      onPageChange: () => {},
      language: 'ar',
      dir: 'rtl',
    })
  );

  assert.match(html, /<nav[^>]*dir="rtl"/);
  assert.match(html, /صفحة 1 من 17/);
  assert.match(html, /<button type="button" disabled=""[^>]*>.*?<span>السابق<\/span><\/button>/);
  assert.doesNotMatch(html, /<button type="button" disabled=""[^>]*><span>التالي<\/span>/);
  assert.match(html, /<button type="button" class="[^"]*"><span>التالي<\/span>/);
  assert.match(html, /aria-current="page"[^>]*>1<\/button>/);

  for (let p = 1; p <= 17; p++) {
    assert.match(html, new RegExp(`>${p}<\\/button>`));
  }

  // Row 1 ends at 10 in its own flex row container, row 2 starts at 11 in the next flex row container.
  assert.match(html, />10<\/button><\/div><div class="flex items-center justify-center[^"]*"><button[^>]*>11<\/button>/);
});

test('Pagination disables Next on last page, hides when totalPages <= 1, and supports English LTR', () => {
  assert.equal(
    ReactDOMServer.renderToStaticMarkup(
      React.createElement(Pagination, {
        currentPage: 1,
        totalPages: 1,
        onPageChange: () => {},
        language: 'ar',
        dir: 'rtl',
      })
    ),
    ''
  );

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(Pagination, {
      currentPage: 17,
      totalPages: 17,
      onPageChange: () => {},
      language: 'en',
      dir: 'ltr',
    })
  );

  assert.match(html, /<nav[^>]*dir="ltr"/);
  assert.match(html, /Page 17 of 17/);
  assert.match(html, /Previous/);
  assert.match(html, /disabled=""[^>]*><span>Next<\/span>/);
  assert.match(html, /aria-current="page"[^>]*>17<\/button>/);
});

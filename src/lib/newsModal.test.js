// 사용: node --test src/lib/*.test.js
// 새 소식 창과 설정에 버튼과 링크가 제대로 나오는지 본다
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

const GO = /<a [^>]*href="https:\/\/economy\.texaschess\.kr\/"[^>]*target="_blank"[^>]*>([^<]*)<\/a>/;
const noop = () => {};
let vite;
const load = (path) => vite.ssrLoadModule(path);

before(async () => {
  vite = await createServer({ root: fileURLToPath(new URL('../..', import.meta.url)), server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
});
after(() => vite.close());

async function modal(name) {
  const { NewsModal } = await load('/src/components/Prompts.jsx');
  const news = (await load('/src/lib/news.js'))[name];
  return renderToStaticMarkup(createElement(NewsModal, { news, onClose: noop, onAnswer: noop }));
}

test('출시 소식: 이코노미로 가는 버튼과 닫기 버튼이 있고 동의는 묻지 않는다', async () => {
  const html = await modal('LAUNCH');
  assert.match(html, /텍사스 이코노미가 새로 나왔어요/);
  assert.equal(html.match(GO)?.[1], '이코노미로 가기');
  assert.match(html, />닫기<\/button>/);
  assert.doesNotMatch(html, /동의하고 보내기/);
});

test('동의 질문: 고르는 버튼 두 개가 그대로 있다', async () => {
  const html = await modal('NEWS');
  assert.match(html, />보내지 않기<\/button>/);
  assert.match(html, />동의하고 보내기<\/button>/);
  assert.doesNotMatch(html, /이코노미로 가기/);
});

test('설정에서 텍사스 이코노미를 열 수 있다', async (t) => {
  // 설정 창은 그릴 때 브라우저의 window와 localStorage를 본다
  globalThis.window = { navigator: {}, matchMedia: () => ({ matches: false }) };
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null }, configurable: true });
  t.after(() => { delete globalThis.window; delete globalThis.localStorage; });
  const { default: Settings } = await load('/src/components/Settings.jsx');
  const { defaultData } = await load('/src/lib/data.js');
  const html = renderToStaticMarkup(createElement(Settings, { data: defaultData(), update: noop, onClose: noop, toast: noop, onTutorial: noop }));
  assert.equal(html.match(GO)?.[1], '텍사스 이코노미 열기');
});

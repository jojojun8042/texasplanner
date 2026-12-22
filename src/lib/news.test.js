// 사용: node --test src/lib/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { NEWS, shouldShowNews } from './news.js';
import { normalizeData } from './data.js';

test('새 소식은 쓰던 사람에게 한 번만 보인다', () => {
  const d = normalizeData({ settings: { tutorialDone: true } });
  assert.equal(shouldShowNews(d), true);
  d.settings.seenNews = NEWS.id;
  assert.equal(shouldShowNews(normalizeData(JSON.parse(JSON.stringify(d)))), false);
  d.settings.seenNews = '예전 소식';
  assert.equal(shouldShowNews(d), true);
});

test('처음 온 사람은 튜토리얼을 먼저 본다', () => {
  assert.equal(shouldShowNews(normalizeData(null)), false);
  assert.equal(shouldShowNews(null), false);
});

const DEC29 = Date.parse('2026-12-29T00:00:00+09:00');
const sendFrom = (settings) => normalizeData({ settings }).settings.economySendFrom;

test('이코노미에 보내기는 동의하기 전까지 꺼져 있다', () => {
  assert.equal(normalizeData(null).settings.economySendFrom, 0);
  assert.equal(sendFrom({ tutorialDone: true }), 0);
  assert.equal(sendFrom({ economyAgreedAt: 0 }), 0, '옛 공지에서 거절한 사람');
});

test('29일부터라는 옛 공지에 동의한 기록은 29일부터 보내는 것으로 바꾼다', () => {
  assert.equal(sendFrom({ economyAgreedAt: 5 }), DEC29);
  assert.equal('economyAgreedAt' in normalizeData({ settings: { economyAgreedAt: 5 } }).settings, false);
});

test('새 공지에서 고른 답은 옛 기록보다 앞선다', () => {
  assert.equal(sendFrom({ economyAgreedAt: 5, economySendFrom: 7 }), 7);
  assert.equal(sendFrom({ economyAgreedAt: 5, economySendFrom: 0 }), 0);
});

test('옛 공지를 본 사람에게도 새 공지를 보여 준다', () => {
  assert.equal(shouldShowNews(normalizeData({ settings: { tutorialDone: true, seenNews: '2026-12-22-economy-consent' } })), true);
});

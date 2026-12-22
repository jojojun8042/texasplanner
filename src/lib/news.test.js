// 사용: node --test src/lib/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAUNCH, NEWS, nextNews } from './news.js';
import { normalizeData } from './data.js';

const user = (settings) => normalizeData({ settings: { tutorialDone: true, ...settings } });

test('출시 소식을 먼저 보여 주고, 닫으면 동의를 묻고, 그 뒤에는 아무것도 띄우지 않는다', () => {
  let d = user({});
  for (const news of [LAUNCH, NEWS]) {
    assert.equal(nextNews(d), news);
    d.settings[news.seen] = news.id;
    d = normalizeData(JSON.parse(JSON.stringify(d))); // 저장했다가 다시 열어도 그대로여야 한다
  }
  assert.equal(nextNews(d), null);
});

test('동의 질문을 이미 본 사람에게는 출시 소식만 보이고 답은 그대로다', () => {
  const d = user({ seenNews: '2026-12-22-economy-now', economySendFrom: 7 });
  assert.equal(nextNews(d), LAUNCH);
  d.settings[LAUNCH.seen] = LAUNCH.id;
  assert.equal(nextNews(d), null);
  assert.equal(d.settings.economySendFrom, 7);
});

test('출시 소식은 테스트 버전이고 랜드의 업그레이드 버전이라고 알린다', () => {
  const text = LAUNCH.points.join(' ');
  assert.match(text, /텍사스 랜드의 업그레이드 버전/);
  assert.match(text, /테스트 버전/);
  assert.equal(LAUNCH.link, 'https://economy.texaschess.kr/');
});

test('처음 온 사람은 튜토리얼을 먼저 본다', () => {
  assert.equal(nextNews(normalizeData(null)), null);
  assert.equal(nextNews(null), null);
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

test('29일부터라는 옛 공지만 본 사람에게도 동의를 다시 묻는다', () => {
  assert.equal(nextNews(user({ seenLaunch: LAUNCH.id, seenNews: '2026-12-22-economy-consent' })), NEWS);
});

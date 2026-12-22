// 사용: node --test src/lib/landReport.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createReporter, createStudyReport } from './landReport.js';

const tick = () => new Promise((r) => setTimeout(r, 5));

test('공부 시작과 끝을 한 번씩만 알린다', async () => {
  const sent = [];
  const r = createReporter(async (on) => (sent.push(on), true), 1);
  r.set(true);
  r.set(true);
  await tick();
  r.set(false);
  await tick();
  assert.deepEqual(sent, [true, false]);
});

test('타이머를 켠 적이 없으면 아무것도 알리지 않는다', async () => {
  const sent = [];
  createReporter(async (on) => (sent.push(on), true), 1).set(false);
  await tick();
  assert.deepEqual(sent, []);
});

test('실패하면 잠시 뒤 다시 알린다', async () => {
  let n = 0;
  const r = createReporter(async () => ++n >= 3, 1);
  r.set(true);
  await new Promise((res) => setTimeout(res, 40));
  assert.equal(n, 3);
});

test('보내는 중에 바뀌면 마지막 상태까지 알린다', async () => {
  const sent = [];
  const r = createReporter(async (on) => { sent.push(on); await tick(); return true; }, 1);
  r.set(true);
  r.set(false);
  await new Promise((res) => setTimeout(res, 40));
  assert.deepEqual(sent, [true, false]);
});

test('그만두면 더 알리지 않는다', async () => {
  let n = 0;
  const r = createReporter(async () => (n++, false), 5);
  r.set(true);
  await new Promise((res) => setTimeout(res, 1));
  r.dispose();
  await new Promise((res) => setTimeout(res, 30));
  assert.equal(n, 1);
});

// 가짜 fetch로 어느 서버에 무엇을 보냈는지 적는다. fail에 든 서버는 늘 실패한다
function fakeServers(t, now, fail = []) {
  const sent = { land: [], economy: [] };
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(now) });
  t.mock.method(globalThis, 'fetch', async (url, { headers, body }) => {
    const name = { 'https://texasland.pages.dev/api/study': 'land', 'https://texaseconomy.pages.dev/api/study': 'economy' }[url];
    assert.equal(headers.authorization, 'Bearer 토큰');
    sent[name].push(JSON.parse(body).on);
    if (fail.includes(name)) throw new Error('연결 안 됨');
    return { ok: true };
  });
  return sent;
}

test('랜드와 이코노미에 공부 시작과 끝을 모두 알린다', async (t) => {
  const sent = fakeServers(t, '2026-12-29T00:00:00+09:00');
  const r = createStudyReport(async () => '토큰', 1000);
  r.set(true, true);
  await tick();
  r.set(false, true);
  await tick();
  r.dispose();
  assert.deepEqual(sent, { land: [true, false], economy: [true, false] });
});

test('이코노미가 실패해도 랜드에는 그대로 알린다', async (t) => {
  const sent = fakeServers(t, '2026-12-29T00:00:00+09:00', ['economy']);
  const r = createStudyReport(async () => '토큰', 1000);
  r.set(true, true);
  await tick();
  r.set(false, true);
  await tick();
  r.dispose();
  assert.deepEqual(sent.land, [true, false]);
});

test('랜드가 실패해도 이코노미에는 그대로 알린다', async (t) => {
  const sent = fakeServers(t, '2026-12-29T00:00:00+09:00', ['land']);
  const r = createStudyReport(async () => '토큰', 1000);
  r.set(true, true);
  await tick();
  r.set(false, true);
  await tick();
  r.dispose();
  assert.deepEqual(sent.economy, [true, false]);
});

test('12월 29일 전에는 랜드에만 알리고, 그날이 되면 이코노미에도 알린다', async (t) => {
  const sent = fakeServers(t, '2026-12-28T23:59:59+09:00');
  const r = createStudyReport(async () => '토큰', 1000);
  r.set(true, true);
  await tick();
  assert.deepEqual(sent, { land: [true], economy: [] });
  t.mock.timers.setTime(Date.parse('2026-12-29T00:00:00+09:00'));
  r.retry();
  await tick();
  r.dispose();
  assert.deepEqual(sent, { land: [true], economy: [true] });
});

test('이코노미에 보내기로 동의하지 않았으면 랜드에만 알린다', async (t) => {
  const sent = fakeServers(t, '2026-12-29T00:00:00+09:00');
  const r = createStudyReport(async () => '토큰', 1000);
  r.set(true, false);
  await tick();
  r.set(false, false);
  await tick();
  r.dispose();
  assert.deepEqual(sent, { land: [true, false], economy: [] });
});

test('공부하는 중에 동의하면 그때부터 이코노미에도 알린다', async (t) => {
  const sent = fakeServers(t, '2026-12-29T00:00:00+09:00');
  const r = createStudyReport(async () => '토큰', 1000);
  r.set(true, false);
  await tick();
  r.set(true, true);
  await tick();
  r.dispose();
  assert.deepEqual(sent, { land: [true], economy: [true] });
});

test('동의를 끄면 이코노미에 끝을 한 번 알리고 더 알리지 않는다', async (t) => {
  const sent = fakeServers(t, '2026-12-29T00:00:00+09:00');
  const r = createStudyReport(async () => '토큰', 1000);
  for (const [on, agreed] of [[true, true], [true, false], [false, false], [true, false]]) {
    r.set(on, agreed);
    await tick();
  }
  r.dispose();
  assert.deepEqual(sent, { land: [true, false, true], economy: [true, false] });
});

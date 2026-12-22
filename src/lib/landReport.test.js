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

const NOW = Date.parse('2026-12-22T19:00:00+09:00');
const DEC29 = Date.parse('2026-12-29T00:00:00+09:00');

// steps: [공부 중인지, 이코노미에 보내기로 한 때(0이면 동의하지 않음)]를 차례로 알린다. at이 있으면 그 시각으로 옮긴 뒤 다시 보내 본다
async function report(t, steps, fail) {
  const sent = fakeServers(t, '2026-12-22T19:00:00+09:00', fail);
  const r = createStudyReport(async () => '토큰', 1000);
  for (const [on, sendFrom, at] of steps) {
    if (at) {
      t.mock.timers.setTime(at);
      r.retry();
    }
    r.set(on, sendFrom);
    await tick();
  }
  r.dispose();
  return sent;
}

test('새 공지에서 동의했으면 오늘 바로 랜드와 이코노미에 모두 알린다', async (t) => {
  assert.deepEqual(await report(t, [[true, NOW], [false, NOW]]), { land: [true, false], economy: [true, false] });
});

test('답하지 않았거나 거절했으면 29일이 지나도 랜드에만 알린다', async (t) => {
  assert.deepEqual(await report(t, [[true, 0], [false, 0], [true, 0, DEC29 + 1000], [false, 0]]), { land: [true, false, true, false], economy: [] });
});

test('29일부터라는 옛 공지에 동의했으면 29일 전에는 랜드에만 알린다', async (t) => {
  assert.deepEqual(await report(t, [[true, DEC29], [false, DEC29], [true, DEC29, DEC29 - 1000]]), { land: [true, false, true], economy: [] });
});

test('29일부터라는 옛 공지에 동의했으면 29일이 되었을 때 이코노미에도 알린다', async (t) => {
  assert.deepEqual(await report(t, [[true, DEC29], [true, DEC29, DEC29]]), { land: [true], economy: [true] });
});

test('옛 공지에 동의했다가 새 공지에서 다시 동의하면 그때부터 알린다', async (t) => {
  assert.deepEqual(await report(t, [[true, DEC29], [true, NOW]]), { land: [true], economy: [true] });
});

test('이코노미에 보낸 적이 없는데 동의를 끄면 끝도 보내지 않는다', async (t) => {
  assert.deepEqual(await report(t, [[true, DEC29], [true, 0], [false, 0, DEC29 + 1000]]), { land: [true, false], economy: [] });
});

test('공부하다가 동의를 끄면 이코노미에 끝을 한 번 알리고 더 알리지 않는다', async (t) => {
  assert.deepEqual(await report(t, [[true, NOW], [true, 0], [false, 0], [true, 0]]), { land: [true, false, true], economy: [true, false] });
});

test('이코노미가 실패해도 랜드에는 그대로 알린다', async (t) => {
  assert.deepEqual((await report(t, [[true, NOW], [false, NOW]], ['economy'])).land, [true, false]);
});

test('랜드가 실패해도 이코노미에는 그대로 알린다', async (t) => {
  assert.deepEqual((await report(t, [[true, NOW], [false, NOW]], ['land'])).economy, [true, false]);
});

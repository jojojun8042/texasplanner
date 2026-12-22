// 텍사스 랜드와 텍사스 이코노미에 공부 시작과 끝을 알린다.
// 두 게임 서버는 이 알림을 받은 시각만 공부로 인정해서, 기록을 꾸며도 포인트나 돈이 생기지 않는다.
// 알림이 실패해도 플래너는 그대로 쓸 수 있고, 연결되면 다시 알린다.

// from: 이 시각부터 알린다. 이코노미는 개인정보처리방침에 미리 알린 날부터다
// consent: 사용자가 동의했을 때만 알린다
const SERVERS = [
  { url: 'https://texasland.pages.dev/api/study', from: 0 },
  { url: 'https://texaseconomy.pages.dev/api/study', from: Date.parse('2026-12-29T00:00:00+09:00'), consent: true },
];

// send(on): 알리고 성공하면 true. 마지막 상태(on)가 서버에 닿을 때까지 retryMs마다 다시 보낸다.
export function createReporter(send, retryMs) {
  let wanted = null;
  let sent = null;
  let busy = false;
  let timer = null;
  let disposed = false;

  async function pump() {
    clearTimeout(timer);
    if (busy || disposed || wanted === sent) return;
    busy = true;
    const value = wanted;
    const ok = await send(value).catch(() => false);
    busy = false;
    if (ok) {
      sent = value;
      pump();
    } else if (!disposed) timer = setTimeout(pump, retryMs);
  }

  return {
    set(on) {
      if (wanted === null && !on) return;
      wanted = on;
      pump();
    },
    retry: pump,
    dispose() {
      disposed = true;
      clearTimeout(timer);
    },
  };
}

async function sendStudyState(server, getToken, on) {
  if (Date.now() < server.from) return false; // 아직 알릴 날이 아니면 나중에 다시 본다
  const res = await fetch(server.url, {
    method: 'POST',
    headers: { authorization: `Bearer ${await getToken()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ on }),
    keepalive: true, // 끝내기를 누르고 바로 화면을 닫아도 보낸다
  });
  return res.ok;
}

// 서버마다 따로 알린다. 한쪽이 실패해도 다른 쪽은 기다리지 않는다.
// getToken: 로그인한 사용자의 ID 토큰을 주는 함수
export function createStudyReport(getToken, retryMs) {
  const reporters = SERVERS.map((server) => createReporter((on) => sendStudyState(server, getToken, on), retryMs));
  return {
    // agreed: 이코노미에 보내기로 동의했는지. 공부하다가 동의를 끄면 끝을 한 번 알리고 그만 보낸다
    set: (on, agreed) => reporters.forEach((r, i) => r.set(on && (agreed || !SERVERS[i].consent))),
    retry: () => reporters.forEach((r) => r.retry()),
    dispose: () => reporters.forEach((r) => r.dispose()),
  };
}

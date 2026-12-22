// 텍사스 랜드와 텍사스 이코노미에 공부 시작과 끝을 알린다.
// 두 게임 서버는 이 알림을 받은 시각만 공부로 인정해서, 기록을 꾸며도 포인트나 돈이 생기지 않는다.
// 알림이 실패해도 플래너는 그대로 쓸 수 있고, 연결되면 다시 알린다.

const LAND = 'https://texasland.pages.dev/api/study';
const ECONOMY = 'https://texaseconomy.pages.dev/api/study';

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

async function sendStudyState(url, getToken, on) {
  const res = await fetch(url, {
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
  let from = 0; // 이코노미에 보내기로 동의한 때. 0이면 동의하지 않았다
  let started = false; // 이코노미에 시작을 보낸 적이 있는지
  const land = createReporter((on) => sendStudyState(LAND, getToken, on), retryMs);
  const economy = createReporter(async (on) => {
    if (on && (!from || Date.now() < from)) return false; // 아직 보내도 되는 때가 아니면 나중에 다시 본다
    if (on) started = true;
    if (!started) return true; // 시작을 보낸 적이 없으면 끝도 보내지 않는다
    return sendStudyState(ECONOMY, getToken, on);
  }, retryMs);
  return {
    // 공부하다가 동의를 끄면 이코노미에 끝을 한 번 알리고 그만 보낸다
    set(on, economyFrom) {
      from = economyFrom;
      land.set(on);
      economy.set(on && from > 0);
      if (from && on) economy.retry(); // 기다리던 중에 새로 동의했으면 바로 보낸다
    },
    retry() {
      land.retry();
      economy.retry();
    },
    dispose() {
      land.dispose();
      economy.dispose();
    },
  };
}

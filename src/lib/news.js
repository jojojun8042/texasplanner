// 새 소식: 사이트에 들어왔을 때 한 번만 보여 준다. 다른 소식을 올릴 때는 새 id로 바꾼다.
// 본 소식의 id는 settings의 seen 칸에 남아서 다른 기기에서도 다시 뜨지 않는다.
export const ECONOMY_URL = 'https://economy.texaschess.kr/';

export const LAUNCH = {
  id: '2026-12-22-economy-launch',
  seen: 'seenLaunch',
  link: ECONOMY_URL,
  title: '텍사스 이코노미가 새로 나왔어요',
  points: [
    '텍사스 랜드의 업그레이드 버전이에요. 공부한 시간이 나라 예산이 되고, 땅과 세금, 주식, 외교까지 다룰 수 있어요.',
    '지금은 테스트 버전이라 규칙이나 숫자가 바뀔 수 있어요.',
    '랜드에서 모은 포인트와 땅은 처음 가입할 때 한 번 게임 돈으로 바꿔 드려요. 랜드의 기록은 그대로 남아요.',
  ],
};

export const NEWS = {
  id: '2026-12-22-economy-now',
  seen: 'seenNews',
  askEconomy: true, // 텍사스 이코노미에 공부 시각을 보내도 되는지 묻는다
  title: '지금부터 텍사스 이코노미에 공부 시각을 보낼까요?',
  points: [
    '보내는 것: 회원 식별값과 타이머를 시작하고 멈춘 시각이에요. 과목이나 할 일 이름은 보내지 않아요.',
    '쓰는 곳: 실제로 공부한 시간인지 확인해서 텍사스 이코노미의 게임 돈으로 바꿔요.',
    '보내는 때: 동의하면 29일을 기다리지 않고 지금부터 보내요. 앞서 12월 29일부터 보내는 데 동의했다면 한 번 더 골라 주세요. 고르지 않으면 그대로 29일부터 보내요.',
    '보관: 텍사스 이코노미에 가입한 사람의 것만 약 40일 동안 보관해요.',
    '동의하지 않아도 플래너와 텍사스 랜드는 그대로 쓸 수 있어요. 다만 12월 30일 새벽 5시부터 공부한 시간은 텍사스 이코노미의 돈이 되지 않아요.',
    '설정에서 언제든 바꿀 수 있어요.',
    '다른 소식: 타이머로 잴 수 있는 공부 시간은 하루 12시간, 연속 6시간이에요.',
  ],
};

// 다음에 보여 줄 소식. 출시 소식이 먼저이고, 그다음이 동의 질문이다. 없으면 null
export function nextNews(data) {
  if (!data || !data.settings.tutorialDone) return null;
  return [LAUNCH, NEWS].find((n) => data.settings[n.seen] !== n.id) || null;
}

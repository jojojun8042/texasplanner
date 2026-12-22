// 새 소식: 사이트에 들어왔을 때 한 번만 보여 준다. 다른 소식을 올릴 때는 NEWS를 새 id로 바꾼다.
// 본 소식의 id는 settings.seenNews에 남아서 다른 기기에서도 다시 뜨지 않는다.
export const NEWS = {
  id: '2026-12-22-economy',
  title: '텍사스 이코노미와 이어져요',
  points: [
    '12월 29일부터 타이머를 시작하고 멈춘 시각을 텍사스 이코노미에도 보내요. 과목이나 할 일 이름은 보내지 않아요.',
    '텍사스 이코노미에서는 12월 30일 새벽 5시부터 타이머로 확인된 공부 시간만 돈으로 바꿔 줘요.',
    '바뀐 개인정보처리방침과 이용약관은 설정에서 볼 수 있어요.',
    '타이머로 잴 수 있는 공부 시간은 하루 12시간, 연속 6시간이에요. 연속 6시간을 채우면 10분 이상 쉰 뒤 다시 시작할 수 있어요.',
  ],
};

export function shouldShowNews(data) {
  return !!data && !!data.settings.tutorialDone && data.settings.seenNews !== NEWS.id;
}

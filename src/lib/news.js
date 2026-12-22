// 새 소식: 사이트에 들어왔을 때 한 번만 보여 준다. 다른 소식을 올릴 때는 NEWS를 새 id로 바꾼다.
// 본 소식의 id는 settings.seenNews에 남아서 다른 기기에서도 다시 뜨지 않는다.
export const NEWS = {
  id: '2026-12-22-study-limit',
  title: '공부 시간 한도가 바뀌었어요',
  points: [
    '타이머로 잴 수 있는 공부 시간이 하루 12시간, 연속 6시간으로 줄었어요.',
    '연속 6시간을 채우면 타이머가 끝나요. 10분 이상 쉬면 다시 시작할 수 있어요.',
    '하루 12시간을 채우면 다음 날 오전 5시부터 다시 잴 수 있어요.',
    '이미 잰 공부 기록은 그대로 남아요.',
  ],
};

export function shouldShowNews(data) {
  return !!data && !!data.settings.tutorialDone && data.settings.seenNews !== NEWS.id;
}

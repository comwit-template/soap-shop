/** Format a KST date, e.g. '2026. 07. 20.'. */
export function kstDate(date: Date): string {
  return date.toLocaleDateString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

/** Format KST date/time in 24-hour notation, e.g. '2026. 07. 20. 15:04:05'. */
export function kstDateTime(date: Date): string {
  const time = date.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Seoul',
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  return `${kstDate(date)} ${time}`
}

/** Compact exact KST minute for operational tables; keep the year across years. */
export function kstCompactDateTime(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${values.year}.${values.month}.${values.day} ${values.hour}:${values.minute}`;
}

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * API display labels for activity/created/updated timestamps; months/years use 30/365 days.
 * Treat future activity as clock skew and display the localized equivalent of "just now".
 */
export function kstRelativeTime(date: Date, now = new Date()): string {
  const elapsed = Math.max(0, now.getTime() - date.getTime())

  if (elapsed < MINUTE) return '방금 전'
  if (elapsed < HOUR) return `${Math.floor(elapsed / MINUTE)}분 전`
  if (elapsed < DAY) return `${Math.floor(elapsed / HOUR)}시간 전`
  if (elapsed < DAY * 2) return '어제'
  if (elapsed < DAY * 7) return `${Math.floor(elapsed / DAY)}일 전`
  if (elapsed < DAY * 30) return `${Math.floor(elapsed / (DAY * 7))}주 전`
  if (elapsed < DAY * 365) return `${Math.floor(elapsed / (DAY * 30))}개월 전`

  return `${Math.floor(elapsed / (DAY * 365))}년 전`
}

/** 한국의 오늘. `2026-07-20` 모양이라 글자 순서가 날짜 순서와 같다. */
export const kstToday = (now = new Date()): string =>
  new Date(now.getTime() + 9 * HOUR).toISOString().slice(0, 10)

export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

/** 토요일과 일요일이면 다음 월요일. 택배가 나가는 날을 정할 때 쓴다. */
export function nextWorkday(date: string): string {
  const day = new Date(date).getUTCDay()
  return addDays(date, day === 6 ? 2 : day === 0 ? 1 : 0)
}

const WEEKDAYS = '일월화수목금토'
/** '7월 20일 월' 처럼 짧게. */
export function shortDate(date: string, { weekday = false } = {}): string {
  const value = new Date(date)
  const text = `${value.getUTCMonth() + 1}월 ${value.getUTCDate()}일`
  return weekday ? `${text} ${WEEKDAYS[value.getUTCDay()]}` : text
}

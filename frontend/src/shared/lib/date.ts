const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

// Building an Intl formatter is far slower than using one, and these run for every message and
// list item: each format is created once and reused.
const formatter = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', options)
const TIME_FORMAT = formatter({ hour: '2-digit', minute: '2-digit' })
const DATE_FORMAT = formatter({ weekday: 'short', day: 'numeric', month: 'short' })
const LONG_DATE_FORMAT = formatter({ weekday: 'long', day: 'numeric', month: 'long' })
const WEEKDAY_FORMAT = { short: formatter({ weekday: 'short' }), long: formatter({ weekday: 'long' }) }
const MONTH_FORMAT = formatter({ month: 'short' })

/** "18:30" */
export function formatTime(value: string | Date): string {
  return TIME_FORMAT.format(new Date(value))
}

/** "Mon 28 Dec" */
export function formatDate(value: string | Date): string {
  return DATE_FORMAT.format(new Date(value))
}

/** "Monday 28 December" */
export function formatLongDate(value: string | Date): string {
  return LONG_DATE_FORMAT.format(new Date(value))
}

/** "Mon" or "Monday" */
export function formatWeekday(value: string | Date, style: 'short' | 'long' = 'short'): string {
  return WEEKDAY_FORMAT[style].format(new Date(value))
}

/** "Dec" */
export function formatMonth(value: string | Date): string {
  return MONTH_FORMAT.format(new Date(value))
}

export function formatDateTime(value: string | Date): string {
  return `${formatDate(value)} · ${formatTime(value)}`
}

export function isSameDay(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString()
}

/** Short timestamp for lists: time today, otherwise the date. */
export function formatShortTimestamp(value: string): string {
  const date = new Date(value)
  return isSameDay(date, new Date()) ? formatTime(date) : formatDate(date)
}

/** "in 25 minutes", "in 3 hours", "tomorrow", "2 days ago". */
export function formatFromNow(value: string | Date, now = Date.now()): string {
  const diff = new Date(value).getTime() - now
  const abs = Math.abs(diff)
  if (abs < HOUR) return relative.format(Math.round(diff / MINUTE), 'minute')
  if (abs < DAY) return relative.format(Math.round(diff / HOUR), 'hour')
  return relative.format(Math.round(diff / DAY), 'day')
}

export function addMinutes(value: string | Date, minutes: number): Date {
  return new Date(new Date(value).getTime() + minutes * MINUTE)
}

/** Value for <input type="datetime-local"> in the user's local time zone. */
export function toDateTimeLocalValue(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

export const TIME = { MINUTE, HOUR, DAY }

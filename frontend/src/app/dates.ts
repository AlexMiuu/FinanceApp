import { addDays, diffDays, weekdayIndex, type ISODate } from "@/domain"

/**
 * Dates as the copy writes them: "Sat 14 Nov", "Mon 16 Nov", "Today, Sat 14 Nov".
 *
 * Formatting only — anything that counts days, weeks or months belongs in
 * `src/domain/calendar.ts`. The strings are English and built by hand rather than
 * through `Intl`, so they do not change shape with the browser's locale while the
 * rest of the copy is still English (OPEN-QUESTIONS #7 covers Romanian).
 */

const WEEKDAY = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const WEEKDAY_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const MONTH_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

const monthIndex = (d: ISODate) => Number(d.slice(5, 7)) - 1
const dayNumber = (d: ISODate) => Number(d.slice(8, 10))

/** "Sat 14 Nov" */
export const shortDate = (d: ISODate) => `${WEEKDAY[weekdayIndex(d)]} ${dayNumber(d)} ${MONTH[monthIndex(d)]}`

/** "Saturday 14 November" — for accessible names, where abbreviations read badly. */
export const longDate = (d: ISODate) =>
  `${WEEKDAY_LONG[weekdayIndex(d)]} ${dayNumber(d)} ${MONTH_LONG[monthIndex(d)]}`

/** "Saturday" — used where a bare weekday reads better than a date ("+ 310 Sunday"). */
export const weekdayLong = (d: ISODate) => WEEKDAY_LONG[weekdayIndex(d)]

/** "Sat" */
export const weekdayShort = (d: ISODate) => WEEKDAY[weekdayIndex(d)]

/** The single letter under a week-chart column. */
export const weekdayLetter = (d: ISODate) => WEEKDAY[weekdayIndex(d)][0]

/** "November", "November 2026" */
export const monthName = (d: ISODate) => MONTH_LONG[monthIndex(d)]
export const monthShort = (d: ISODate) => MONTH[monthIndex(d)]

/** "Today, Sat 14 Nov" / "Yesterday, Fri 13 Nov" / "Thu 12 Nov" — Activity's group headers. */
export function dayGroupLabel(d: ISODate, today: ISODate): string {
  const delta = diffDays(d, today)
  if (delta === 0) return `Today, ${shortDate(d)}`
  if (delta === -1) return `Yesterday, ${shortDate(d)}`
  return shortDate(d)
}

/** "today" / "yesterday" / "" — the suffix on the week chart's detail line. */
export function relativeDay(d: ISODate, today: ISODate): string {
  const delta = diffDays(d, today)
  if (delta === 0) return "today"
  if (delta === -1) return "yesterday"
  if (delta === 1) return "tomorrow"
  return ""
}

/** "in 2 days" / "tomorrow" / "today" — when a scheduled limit change starts. */
export function startsIn(from: ISODate, today: ISODate): string {
  const delta = diffDays(from, today)
  if (delta <= 0) return "today"
  if (delta === 1) return "tomorrow"
  return `in ${delta} days`
}

/** The last day of the month that `d` falls in. */
export const monthEnd = (d: ISODate): ISODate => {
  const first = d.slice(0, 8) + "01"
  const nextMonthFirst =
    monthIndex(d) === 11
      ? `${Number(d.slice(0, 4)) + 1}-01-01`
      : `${d.slice(0, 4)}-${String(monthIndex(d) + 2).padStart(2, "0")}-01`
  return addDays(nextMonthFirst, -1) > first ? addDays(nextMonthFirst, -1) : first
}

/** "13:30" — the time an entry was logged. See OPEN-QUESTIONS #15. */
export const timeOfDay = (iso: string | undefined): string | null => {
  if (!iso || !iso.includes("T")) return null
  return iso.slice(11, 16)
}

/** Today on the device's own calendar, for screens backed by the server rather than the sample month. */
export function todayLocal(now = new Date()): ISODate {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

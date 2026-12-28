import { suggestCategory } from "../domain/categories"
import type { StatementRow } from "../domain/importing"
import { lei } from "../domain/money"

/**
 * A deliberately small CSV reader: a date, a description and a signed amount, in
 * any column order, separated by commas or semicolons, with or without a header.
 *
 * TODO(decision #13): real statements vary by bank — some split debit and credit
 * into two columns, which this does not understand — and PDFs need text
 * extraction, so parsing belongs on the server. Lines it cannot read are counted
 * and reported rather than dropped in silence. Nothing is saved here: the rows
 * exist only until the user confirms the list, and the file never leaves the browser.
 */
export interface ParsedStatement {
  rows: StatementRow[]
  /** Lines that looked like data but could not be read. */
  unread: number
}

/**
 * One delimiter per file, never both: a semicolon file usually writes decimals
 * with a comma, and splitting on that comma would cut "-34,50" into 34 and 50.
 */
function separatorFor(lines: string[]): RegExp {
  const delimiter = [";", "\t"].find((d) => lines.some((line) => line.includes(d))) ?? ","
  return new RegExp(`${delimiter}(?=(?:[^"]*"[^"]*")*[^"]*$)`)
}

/** ISO, or the day-first forms Romanian banks export (14.11.2026, 14/11/2026). */
export function readDate(cell: string): string | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cell)
  const dayFirst = /^(\d{2})[./](\d{2})[./](\d{4})$/.exec(cell)
  const parts = iso ? [iso[1], iso[2], iso[3]] : dayFirst ? [dayFirst[3], dayFirst[2], dayFirst[1]] : null
  if (!parts) return null
  const value = parts.join("-")
  const check = new Date(value + "T00:00:00Z")
  return !Number.isNaN(check.getTime()) && check.toISOString().slice(0, 10) === value ? value : null
}

/** "-34,50", "1.234,56", "1,234.56", "-1 234.5". The last separator is the decimal one. */
export function readAmount(cell: string): number | null {
  const s = cell.replace(/\s/g, "")
  if (!/^[-+]?\d{1,3}(?:[.,]?\d{3})*(?:[.,]\d{1,2})?$/.test(s)) return null
  const decimal = /[.,](\d{1,2})$/.exec(s)
  const whole = (decimal ? s.slice(0, -decimal[0].length) : s).replace(/[.,]/g, "")
  const value = Number(decimal ? `${whole}.${decimal[1]}` : whole)
  return Number.isFinite(value) ? value : null
}

/** "POS KAUFLAND 1140 CLUJ-NAPOCA" → "Kaufland". Best effort. */
function cleanMerchant(raw: string): string {
  const words = raw
    .replace(/\b(POS|CARD|PLATA|TRANZACTIE|REF|TID)\b/gi, " ")
    .replace(/\b[\d/.-]{3,}\b/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
  const name = words.join(" ").toLowerCase()
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : "Expense"
}

export function parseCsv(text: string): ParsedStatement {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0)
  const separator = separatorFor(lines)
  const rows: StatementRow[] = []
  let unread = 0

  for (const [index, line] of lines.entries()) {
    const cells = line.split(separator).map((c) => c.trim().replace(/^"|"$/g, "").trim())
    const dateAt = cells.findIndex((c) => readDate(c) !== null)
    // A line with no date is a header or a footer, not a transaction.
    if (dateAt === -1) continue
    const amountAt = cells.findIndex((c, i) => i !== dateAt && readAmount(c) !== null && readDate(c) === null)
    const amount = amountAt === -1 ? null : readAmount(cells[amountAt])
    if (amount === null || amount === 0) {
      unread += 1
      continue
    }

    const raw = cells.filter((c, i) => i !== dateAt && i !== amountAt && c !== "").join(" ")
    const name = cleanMerchant(raw)
    rows.push({
      id: `csv-${index}`,
      date: readDate(cells[dateAt])!,
      raw: raw || name,
      name,
      category: suggestCategory(name) ?? "other",
      amount: lei(Math.abs(amount)),
      credit: amount > 0,
      on: true,
    })
  }

  return { rows, unread }
}

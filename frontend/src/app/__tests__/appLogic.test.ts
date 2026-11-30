import { describe, expect, it } from 'vitest'
import { HISTORY, PERSONAL, TODAY } from '../../domain/fixtures/november'
import { lei } from '../../domain/money'
import { emptyFilters, filterExpenses, groupExpenses } from '../activityFilters'
import { parseCsv, readAmount, readDate } from '../parseCsv'
import { repeatChips } from '../repeatChips'

describe('the Again chips', () => {
  it('gives the three the design shows on the sample month', () => {
    expect(repeatChips(PERSONAL, TODAY).map((c) => [c.name, c.amount])).toEqual([
      ['Lunch', lei(38)],
      ['Coffee', lei(14)],
      ['Bolt', lei(18)],
    ])
  })

  it('hides the row when fewer than three names repeat', () => {
    expect(repeatChips(PERSONAL.slice(0, 3), TODAY)).toEqual([])
  })
})

describe('reading a statement CSV', () => {
  it('reads ISO and day-first dates, and refuses days that do not exist', () => {
    expect(readDate('2026-11-14')).toBe('2026-11-14')
    expect(readDate('14.11.2026')).toBe('2026-11-14')
    expect(readDate('14/11/2026')).toBe('2026-11-14')
    expect(readDate('31.02.2026')).toBeNull()
  })

  it('takes the last separator as the decimal one', () => {
    expect(readAmount('-34,50')).toBe(-34.5)
    expect(readAmount('1.234,56')).toBe(1234.56)
    expect(readAmount('1,234.56')).toBe(1234.56)
    expect(readAmount('-1 234.5')).toBe(-1234.5)
    expect(readAmount('POS 0218')).toBeNull()
  })

  it('marks money in as a credit and skips the header', () => {
    const { rows, unread } = parseCsv(
      'Date;Description;Amount\n14.11.2026;POS FARMACIA TEI 0218;-34,50\n10.11.2026;INCASARE SALARIU;7400,00\n',
    )
    expect(unread).toBe(0)
    expect(rows.map((r) => [r.date, r.amount, r.credit, r.category])).toEqual([
      ['2026-11-14', lei(34.5), false, 'health'],
      ['2026-11-10', lei(7400), true, 'other'],
    ])
  })

  it('reads a comma-separated file with quoted amounts', () => {
    const { rows } = parseCsv('2026-11-14,"Kaufland, Cluj","-1,234.56"\n')
    expect(rows.map((r) => [r.amount, r.raw])).toEqual([[lei(1234.56), 'Kaufland, Cluj']])
  })

  it('counts a dated line it cannot read instead of dropping it silently', () => {
    const { rows, unread } = parseCsv('2026-11-14,Shop,-10\n2026-11-13,Shop,pending\n')
    expect([rows.length, unread]).toEqual([1, 1])
  })
})

describe('Activity filters', () => {
  const run = (query: string, f = emptyFilters) => filterExpenses(PERSONAL, HISTORY, query, f)

  it('searches by name or by exact amount', () => {
    expect(run('lunch').every((e) => e.name === 'Lunch')).toBe(true)
    expect(run('620').map((e) => e.name)).toEqual(['Winter tyres'])
  })

  it('narrows to days over the limit', () => {
    const dates = new Set(run('', { ...emptyFilters, overOnly: true }).map((e) => e.date))
    expect(dates.has('2026-11-11')).toBe(true)
    expect(dates.has(TODAY)).toBe(false)
  })

  it('groups newest day first and newest entry first, with the day total', () => {
    const [today] = groupExpenses(PERSONAL, 'newest')
    expect(today.date).toBe(TODAY)
    expect(today.items.map((e) => e.name)).toEqual(['Lunch', 'Bolt', 'Mega Image', 'Coffee'])
    expect(today.total).toBe(lei(162))
  })

  it('makes one flat list for largest first', () => {
    const groups = groupExpenses(PERSONAL, 'largest')
    expect(groups).toHaveLength(1)
    expect(groups[0].items[0].name).toBe('Winter tyres')
  })
})

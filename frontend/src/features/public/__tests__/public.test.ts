// The acceptance rows of handoff-public/docs/PUBLIC-PAGES.md §11 that are logic, not layout.
import { describe, expect, it } from 'vitest'
import { lei, suggestedDailyLimit, EMPTY_SPLIT } from '../../../domain'
import {
  DEFAULT_PLAN,
  allocationParts,
  capStatus,
  climbHeights,
  firstDayFrom,
  lastSquareSmaller,
  limitReason,
  netOf,
  splitLine,
  stepLimit,
  switchMode,
  typedLimit,
  weekDays,
  type Plan,
} from '../plan'
import { resolveRoute } from '../routing'

const split = { home: lei(1800), food: lei(900), transport: lei(300), fun: lei(500), savings: lei(600) }
const planned: Plan = { ...DEFAULT_PLAN, split }

describe('calculator', () => {
  it('opens on 8 000 gross, 4 680 take-home', () => {
    expect(netOf(DEFAULT_PLAN)).toBe(lei(4680))
  })
  it('switching mode converts the figure both ways', () => {
    const net = switchMode(DEFAULT_PLAN, 'net')
    expect(net.value).toBe('4680')
    expect(netOf(net)).toBe(lei(4680))
    expect(switchMode(net, 'gross').value).toBe('8000')
  })
  it('an empty field switches to an empty field', () => {
    expect(switchMode({ ...DEFAULT_PLAN, value: '' }, 'net').value).toBe('')
  })
})

describe('split', () => {
  it('says which line applies', () => {
    expect(splitLine(lei(4680), EMPTY_SPLIT)).toBe('none')
    expect(splitLine(lei(4680), split)).toBe('some')
    expect(splitLine(lei(4100), split)).toBe('all')
    expect(splitLine(lei(4680), { ...split, home: lei(4000) })).toBe('over')
  })
  it('notes the smaller last square', () => {
    expect(lastSquareSmaller(lei(4680))).toBe(true)
    expect(lastSquareSmaller(lei(4600))).toBe(false)
  })
  it('the sign-up bar is the five jobs in order, then the rest', () => {
    const parts = allocationParts(lei(4680), split)
    expect(parts.map((p) => p.key)).toEqual(['home', 'food', 'transport', 'fun', 'savings', 'rest'])
    expect(parts[0].width).toBe('38.5%')
    expect(allocationParts(lei(4680), { ...split, home: lei(4000) }).map((p) => p.key)).not.toContain('rest')
  })
})

describe('goal and challenge demos', () => {
  it('climbs one bar a month, at most 24, or shows 12 outlines', () => {
    expect(climbHeights(5)).toHaveLength(5)
    expect(climbHeights(40)).toHaveLength(24)
    expect(climbHeights(null)).toHaveLength(12)
  })
  it('the weekly cap starts at 90 of 150 and goes 20 over after three dinners', () => {
    expect(capStatus(0)).toMatchObject({ spent: lei(90), over: false, amount: lei(60) })
    expect(capStatus(3)).toMatchObject({ spent: lei(210), over: true, amount: lei(60) })
    expect(capStatus(2)).toMatchObject({ spent: lei(170), over: true, amount: lei(20) })
  })
  it('a logged try breaks Saturday; Sunday is never kept yet', () => {
    expect(weekDays(false)).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'off'])
    expect(weekDays(true)[5]).toBe('bad')
  })
})

describe('first day', () => {
  it('suggests 70 with the plan, 150 without a split, and says why', () => {
    expect(suggestedDailyLimit(netOf(planned), split)).toBe(lei(70))
    expect(limitReason(lei(4680), split)).toBe('plan')
    expect(limitReason(lei(4680), EMPTY_SPLIT)).toBe('noSplit')
    expect(limitReason(0, EMPTY_SPLIT)).toBe('noSalary')
  })
  it('steps by 10 between 10 and 2 000', () => {
    expect(stepLimit(lei(10), -1)).toBe(lei(10))
    expect(stepLimit(lei(70), 1)).toBe(lei(80))
    expect(stepLimit(lei(2000), 1)).toBe(lei(2000))
    expect(typedLimit('2500')).toBe(lei(2000))
    expect(typedLimit('5')).toBe(lei(5))
  })
  it('saves category limits from the split, and a goal only if one was chosen (P4)', () => {
    const unchosen = firstDayFrom(planned, lei(70), lei(4680), 'Your goal', 'Holiday')
    expect(unchosen).toEqual({
      limit: lei(70),
      bank: lei(4680),
      categoryLimits: { food: lei(900), transport: lei(300), home: lei(1800), fun: lei(500), health: 0, other: 0 },
      goal: null,
    })
    expect(firstDayFrom({ ...planned, goalChosen: true }, lei(70), 0, 'Your goal', 'Holiday').goal).toEqual({
      name: 'Holiday',
      total: lei(3000),
    })
    const own = { ...planned, goal: 'own' as const, goalName: '  ', goalPrice: '5000', goalChosen: true }
    expect(firstDayFrom(own, lei(70), 0, 'Your goal', 'Your own').goal).toEqual({ name: 'Your goal', total: lei(5000) })
  })
})

describe('routing', () => {
  it('signed out: landing, sign up, sign in; the old calculator is the landing page', () => {
    expect(resolveRoute('/', '', false, null)).toEqual({ screen: 'landing', to: null })
    expect(resolveRoute('/signup', '', false, null)).toEqual({ screen: 'signup', to: null })
    expect(resolveRoute('/signin', '', false, null)).toEqual({ screen: 'signin', to: null })
    expect(resolveRoute('/calculator-salariu', '', false, null)).toEqual({ screen: 'landing', to: '/' })
    expect(resolveRoute('/nowhere', '', false, null)).toEqual({ screen: 'landing', to: '/' })
  })
  it('signed out: the code and first day need an account; app paths ask for sign-in', () => {
    expect(resolveRoute('/verify', '', false, 'verify')).toEqual({ screen: 'signup', to: '/signup' })
    expect(resolveRoute('/setup', '', false, 'setup')).toEqual({ screen: 'landing', to: '/' })
    expect(resolveRoute('/activity', '', false, null)).toEqual({ screen: 'signin', to: null })
    expect(resolveRoute('/', '?login=error', false, 'setup').screen).toBe('signin')
  })
  it('signed in: Home, unless a new account is still on the code or first day', () => {
    expect(resolveRoute('/signin', '', true, null)).toEqual({ screen: 'app', to: '/' })
    expect(resolveRoute('/signup', '', true, null)).toEqual({ screen: 'app', to: '/' })
    expect(resolveRoute('/activity', '', true, null)).toEqual({ screen: 'app', to: null })
    expect(resolveRoute('/signup', '', true, 'verify')).toEqual({ screen: 'verify', to: '/verify' })
    expect(resolveRoute('/', '?login=ok', true, 'setup')).toEqual({ screen: 'setup', to: '/setup' })
    expect(resolveRoute('/', '?login=ok', true, null)).toEqual({ screen: 'app', to: '/' })
  })
})

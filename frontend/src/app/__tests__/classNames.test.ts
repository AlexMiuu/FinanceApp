import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SPACING_NAMES, TYPE_STYLES, cn } from '../../lib/utils'

// The app theme and the public pages' additions both declare utilities cn() must know.
const theme = ['argali-theme.css', 'argali-public.css']
  .map((file) => readFileSync(new URL(`../../styles/${file}`, import.meta.url), 'utf-8'))
  .join('\n')
const declared = (pattern: RegExp) => [...theme.matchAll(pattern)].map((m) => m[1]).sort()

describe('merging design-system class names', () => {
  it('keeps a type style when a colour follows it', () => {
    expect(cn('text-body-strong', 'text-on-block')).toBe('text-body-strong text-on-block')
    expect(cn('text-button text-ink')).toBe('text-button text-ink')
  })

  it('lets a later size, spacing or height replace an earlier one', () => {
    expect(cn('text-body', 'text-caption')).toBe('text-caption')
    expect(cn('px-ar-6', 'px-ar-2')).toBe('px-ar-2')
    expect(cn('min-h-field', 'min-h-cta')).toBe('min-h-cta')
  })

  it('knows every type style the theme declares', () => {
    expect([...TYPE_STYLES].sort()).toEqual(declared(/--text-([a-z-]+?):\s/g).filter((n) => !n.includes('--')))
  })

  it('knows every spacing name the theme declares', () => {
    expect([...SPACING_NAMES].sort()).toEqual(declared(/--spacing-([a-z0-9-]+):\s/g))
  })
})

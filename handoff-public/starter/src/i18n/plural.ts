/** Fills the {placeholders} in public-pages.json. Placeholders ending in Lei or Count carry their unit. */
export type Locale = 'ro' | 'en';

const UNITS = {
  leu: { ro: ['leu', 'lei'], en: ['leu', 'lei'] },
  month: { ro: ['lună', 'luni'], en: ['month', 'months'] },
} as const;

/** Romanian puts "de" before the noun from 20 up, except when the last two digits are 01 to 19. */
export function countLabel(n: number, unit: keyof typeof UNITS, locale: Locale, shown = String(n)): string {
  const [one, many] = UNITS[unit][locale];
  if (n === 1) return `${shown} ${unit === 'leu' && locale === 'en' ? many : one}`;
  const de = locale === 'ro' && Number.isInteger(n) && n >= 20 && (n % 100 === 0 || n % 100 >= 20);
  return `${shown} ${de ? 'de ' : ''}${many}`;
}

export const fill = (template: string, vars: Record<string, string> = {}): string =>
  template.replace(/\{(\w+)\}/g, (all, name: string) => vars[name] ?? all);

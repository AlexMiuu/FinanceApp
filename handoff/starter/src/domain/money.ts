/** Money is an integer number of bani (1 leu = 100 bani). Never store or add floating point lei. */
export type Bani = number;

export const lei = (n: number): Bani => Math.round(n * 100);

const NBSP = ' ';
const group = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);

/** "1 282", "4 230". Whole lei, rounded, sign dropped. Use for the big numbers and limits. */
export function formatLeiWhole(b: Bani): string {
  return group(Math.round(Math.abs(b) / 100));
}

/** "162", "87,35". Decimals only when there are some; comma decimal; sign dropped. */
export function formatLei(b: Bani): string {
  const a = Math.abs(b);
  const whole = Math.floor(a / 100);
  const frac = a % 100;
  return group(whole) + (frac ? ',' + String(frac).padStart(2, '0') : '');
}

/** "−52" / "52": whole lei with a real minus sign, for signed figures such as the week pot. */
export function formatSignedWhole(b: Bani): string {
  return (b < 0 ? '−' : '') + formatLeiWhole(b);
}

/** Parse what the keypad holds ("12,5", "45", "0,"). Returns 0 for anything unusable. */
export function parseAmount(input: string): Bani {
  const n = parseFloat((input || '0').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? lei(n) : 0;
}

/**
 * The Add keypad. Up to 5 integer digits and 2 decimals; one comma; leading zeros dropped.
 * keys: '0'-'9', ',', '⌫'. Physical keyboard maps '.' to ','.
 */
export function pressKey(current: string, key: string): string {
  if (key === '⌫') return current.slice(0, -1);
  if (key === ',') return current.includes(',') ? current : (current || '0') + ',';
  if (!/^\d$/.test(key)) return current;
  const [int, frac] = current.split(',');
  if (frac !== undefined) return frac.length < 2 ? current + key : current;
  return (current + key).replace(/^0+(?=\d)/, '').slice(0, 5);
}

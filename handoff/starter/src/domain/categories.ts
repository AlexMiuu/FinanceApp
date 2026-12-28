export type CategoryKey = 'food' | 'transport' | 'home' | 'fun' | 'health' | 'other';

/** Display names are the user-facing words. Keep exactly these. */
export const CATEGORY_LABEL: Record<CategoryKey, string> = {
  food: 'Food',
  transport: 'Transport',
  home: 'Home and bills',
  fun: 'Going out',
  health: 'Health',
  other: 'Other',
};
export const CATEGORY_KEYS = Object.keys(CATEGORY_LABEL) as CategoryKey[];

const RULES: Array<[CategoryKey, RegExp]> = [
  ['food', /mega|lidl|carrefour|kaufland|profi|penny|auchan|pizza|lunch|coffee|cafea|cafe|restaurant|mc ?d|kfc|shaorma|bakery|brutarie/],
  ['transport', /bolt|uber|metrou|benzin|petrom|omv|rompetrol|ratb|cfr|taxi|parcare|parking/],
  ['home', /chirie|rent|enel|digi|engie|apa nova|gaz|utilit|internet|vodafone|orange|telekom|electrica/],
  ['fun', /cinema|bar |club|concert|bilet|pub|beer|bere|teatru/],
  ['health', /farmaci|catena|helpnet|sensiblu|doctor|clinic|dentist|medic|regina maria/],
];

/** Suggest a category from a name. Returns null when nothing matches; the UI then shows no suggestion
 *  and falls back to Food on save. The user can always change it ("Food · change"). */
export function suggestCategory(name: string): CategoryKey | null {
  const n = (name || '').toLowerCase().trim();
  if (!n) return null;
  for (const [key, re] of RULES) if (re.test(n + ' ')) return key;
  return null;
}

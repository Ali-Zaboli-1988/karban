/**
 * normalizeFa — single source of truth for Persian text normalization.
 * Used for: *Normalized DB columns, Meilisearch documents, search queries, banned-word matching.
 * Display text is NEVER replaced by this output.
 */
const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_INDIC = '۰۱۲۳۴۵۶۷۸۹';

export function normalizeFa(input: string | null | undefined): string {
  if (!input) return '';
  let s = input.normalize('NFKC');

  // digits → latin
  s = s.replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC.indexOf(d)));
  s = s.replace(/[۰-۹]/g, (d) => String(PERSIAN_INDIC.indexOf(d)));

  s = s
    .replace(/[يىئ]/g, (c) => (c === 'ئ' ? 'ی' : 'ی')) // Arabic yeh/alef maksura/hamza-yeh → ی
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/[أإٱآ]/g, 'ا')
    .replace(/ؤ/g, 'و');

  // diacritics (harakat), tatweel, direction/format marks
  s = s.replace(/[\u064B-\u065F\u0670\u0640\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');

  // ZWNJ (half-space) removed so «نرم‌افزار» == «نرم افزار» == «نرمافزار»
  s = s.replace(/\u200C/g, '');

  s = s.replace(/[ء]/g, '');
  s = s.replace(/\s+/g, ' ').trim().toLowerCase();
  return s;
}

/**
 * searchKey — normalizeFa + all spaces/punctuation removed.
 * «نرم‌افزار» == «نرم افزار» == «نرمافزار». Use for dedup, exact-ish lookups and
 * as an extra Meilisearch field (index BOTH normalizeFa and searchKey of titles/skills).
 */
export function searchKey(input: string | null | undefined): string {
  return normalizeFa(input).replace(/[^\p{L}\p{N}]+/gu, '');
}

export const dedupKey = searchKey;

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

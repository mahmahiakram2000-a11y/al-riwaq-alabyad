export function normalizeEncyclopediaSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/['’‘´]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesEncyclopediaSearch(query: string, ...values: string[]): boolean {
  const normalizedQuery = normalizeEncyclopediaSearch(query);
  if (!normalizedQuery) return true;
  return values.some((value) => normalizeEncyclopediaSearch(value).includes(normalizedQuery));
}

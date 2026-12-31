const normalize = (value: string) => value.normalize('NFKC').toLocaleLowerCase('en');

export function matchesQuery(text: string, query: string) {
  const haystack = normalize(text);
  return normalize(query).trim().split(/\s+/u).every((term) => haystack.includes(term));
}

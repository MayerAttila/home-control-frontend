export function audio(name: string) {
  const clean = name.replace(
    /(?:^|[. _-])(?:hun?(?:garian)?[. _-]?sub(?:s|bed)?|sub[. _-]?hun?)(?=$|[. _-])/gi,
    " ",
  );
  return /(?:^|[. _-])(?:HUN|HU|Hungarian)(?=$|[. _-])/i.test(clean);
}
export function quality(name: string) {
  return name
    .match(/(?:^|[. _-])(2160p|1080[pi]|720p|480p|4K)(?=$|[. _-])/i)?.[1]
    .toLowerCase();
}
export function preferred(name: string) {
  const q = quality(name);
  return audio(name) && (q === "1080p" || q === "720p");
}
export function rank(name: string) {
  const q = quality(name);
  return (audio(name) ? 0 : 3) + (q === "1080p" ? 0 : q === "720p" ? 1 : 2);
}
export function tags(name: string) {
  const lang = name
    .match(/(?:^|[. _-])(ENG|MULTI|DUAL)(?=$|[. _-])/i)?.[1]
    .toUpperCase();
  return (
    (quality(name) || "Ismeretlen felbontás") +
    " · " +
    (audio(name)
      ? "Magyar hang a cím alapján"
      : lang
        ? lang + " jelölés · Magyar hang nem igazolt"
        : "Nyelv ismeretlen")
  );
}

export async function searchTitles<
  T extends { releases?: unknown[]; error?: string; demo?: boolean },
>(
  localized: string,
  original: string | undefined,
  search: (title: string) => Promise<T>,
): Promise<T> {
  const first = original?.trim();
  if (!first || first.toLowerCase() === localized.trim().toLowerCase())
    return search(localized);
  const result = await search(first);
  if (result.error || result.demo || result.releases?.length) return result;
  return search(localized);
}

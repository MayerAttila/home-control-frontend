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
export function badges(name: string) {
  const q = quality(name);
  const resolution =
    q === "2160p"
      ? "4K · 2160p"
      : q === "4k"
        ? "4K"
        : q === "1080p"
          ? "Full HD · 1080p"
          : q === "720p"
            ? "HD · 720p"
            : (q ?? "Felbontás nincs megadva");
  const languages: string[] = [];
  if (audio(name)) languages.push("Magyar");
  const clean = name.replace(
    /(?:^|[. _-])(?:eng(?:lish)?[. _-]?sub(?:s|bed)?|sub[. _-]?eng)(?=$|[. _-])/gi,
    " ",
  );
  if (/(?:^|[. _-])(?:ENG|English)(?=$|[. _-])/i.test(clean))
    languages.push("Angol");
  if (
    languages.length < 2 &&
    /(?:^|[. _-])(?:MULTI|DUAL)(?=$|[. _-])/i.test(name)
  )
    languages.push("Többnyelvű");
  return { resolution, languages, known: !!q };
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

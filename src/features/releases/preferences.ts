type Category = "hun" | "eng" | null;
const sub =
  /(?:^|[. _\[\]()-])(?:(?:hu|hun|hungarian|magyar)[. _-]?(?:subs?|subbed|subtitles?|felirat(?:os)?)|(?:subs?|subtitles?|felirat)[. _-]?(?:hu|hun|hungarian|magyar)|feliratos)(?=$|[. _\[\]()-])/i;
export function hungarianSub(name: string) {
  return sub.test(name);
}
export function audio(name: string, category?: Category) {
  if (category) return category === "hun";
  const clean = name.replace(new RegExp(sub, "gi"), " ");
  return /(?:^|[. _\[\]()-])(?:HUN|HU|Hungarian|szinkronos)(?=$|[. _\[\]()-])/i.test(
    clean,
  );
}
export function quality(name: string) {
  return name
    .match(/(?:^|[. _-])(2160p|1080[pi]|720p|480p|4K)(?=$|[. _-])/i)?.[1]
    .toLowerCase();
}
export function preferred(name: string, category?: Category) {
  const q = quality(name);
  return audio(name, category) && (q === "1080p" || q === "720p");
}
export function rank(name: string, category?: Category) {
  const q = quality(name);
  return (
    (audio(name, category) ? 0 : 3) + (q === "1080p" ? 0 : q === "720p" ? 1 : 2)
  );
}
export function badges(name: string, category?: Category) {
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
  if (audio(name, category)) languages.push("Magyar");
  const clean = name.replace(
    /(?:^|[. _-])(?:eng(?:lish)?[. _-]?sub(?:s|bed)?|sub[. _-]?eng)(?=$|[. _-])/gi,
    " ",
  );
  if (
    category === "eng" ||
    /(?:^|[. _-])(?:ENG|English)(?=$|[. _-])/i.test(clean)
  )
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

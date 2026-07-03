export type PathSeg =
  | { readonly type: "key"; readonly key: string }
  | { readonly type: "index"; readonly index: number };

/**
 * diff 경로 문자열을 세그먼트로 분해한다.
 * 예: `a.items[0].@id` → [key a, key items, index 0, key @id]
 */
export function parsePath(path: string): PathSeg[] {
  if (path === "") return [];
  const segs: PathSeg[] = [];
  for (const part of path.split(".")) {
    const match = part.match(/^([^[]*)((?:\[\d+\])*)$/);
    if (!match) {
      segs.push({ type: "key", key: part });
      continue;
    }
    const name = match[1];
    if (name !== "") segs.push({ type: "key", key: name });
    const indices = match[2].match(/\d+/g) ?? [];
    for (const n of indices) segs.push({ type: "index", index: Number(n) });
  }
  return segs;
}

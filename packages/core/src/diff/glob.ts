const SPECIAL = /[.+^${}()|[\]\\]/g;

/** 간단한 glob → RegExp. `*`는 임의 문자열(경로 구분 포함), `?`는 한 문자. */
export function globToRegExp(glob: string): RegExp {
  let out = "";
  for (const ch of glob) {
    if (ch === "*") out += ".*";
    else if (ch === "?") out += ".";
    else out += ch.replace(SPECIAL, "\\$&");
  }
  return new RegExp(`^${out}$`);
}

/** 패턴 목록 중 하나라도 경로 전체와 매칭되면 true를 반환하는 매처. */
export function makeIgnoreMatcher(patterns: string[]): (path: string) => boolean {
  const regexes = patterns.filter((p) => p.trim() !== "").map(globToRegExp);
  if (regexes.length === 0) return () => false;
  return (path: string) => regexes.some((re) => re.test(path));
}

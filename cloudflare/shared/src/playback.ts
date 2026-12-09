/** developer-platform/stream: 재생 허용 국가 입력을 해석한다. */

/**
 * "kr, jp" → ["KR", "JP"]. 비어 있으면 빈 배열(제한 없음),
 * ISO 3166-1 alpha-2 형식이 아닌 값이 하나라도 있으면 undefined를 돌려준다.
 */
export function parseCountries(input: string): string[] | undefined {
  const tokens = input
    .split(/[\s,]+/)
    .map((t) => t.trim().toUpperCase())
    .filter((t) => t !== "");
  if (tokens.some((t) => !/^[A-Z]{2}$/.test(t))) return undefined;
  return [...new Set(tokens)];
}

/** 허용 국가가 있는데 요청 국가가 그 안에 없으면(또는 알 수 없으면) 재생을 막는다. */
export function isCountryBlocked(allowed: string[], viewerCountry: string | undefined): boolean {
  return allowed.length > 0 && (viewerCountry === undefined || !allowed.includes(viewerCountry));
}

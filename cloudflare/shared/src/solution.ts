/** 파트너 솔루션의 입력 규칙. shop 화면과 shop-api가 같은 규칙을 쓴다. */

/** 설명의 최대 길이. 글자 수가 아니라 UTF-8 바이트 수다 (한글은 한 글자에 3바이트). */
export const DESCRIPTION_MAX_BYTES = 1000;

export const utf8Bytes = (text: string): number => new TextEncoder().encode(text).length;

/**
 * 설명을 저장할 형태로 다듬는다. 줄바꿈을 \n으로 통일하고 앞뒤 공백을 지운다.
 * 폼 전송은 줄바꿈을 \r\n으로 바꾸므로, 통일하지 않으면 화면의 바이트 수와 서버의 바이트 수가 달라진다.
 * @returns 다듬은 설명. 최대 길이를 넘으면 undefined
 */
export function normalizeDescription(input: string): string | undefined {
  const text = input.replace(/\r\n?/g, "\n").trim();
  return utf8Bytes(text) <= DESCRIPTION_MAX_BYTES ? text : undefined;
}

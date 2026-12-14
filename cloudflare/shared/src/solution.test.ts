import { describe, expect, it } from "vitest";
import { DESCRIPTION_MAX_BYTES, normalizeDescription, utf8Bytes } from "./solution.ts";

describe("normalizeDescription", () => {
  it("counts bytes, not characters", () => {
    expect(utf8Bytes("가")).toBe(3);
    expect(normalizeDescription("가".repeat(333))).toBe("가".repeat(333));
    expect(normalizeDescription("가".repeat(334))).toBeUndefined();
  });

  it("accepts exactly the limit and rejects one byte more", () => {
    expect(normalizeDescription("a".repeat(DESCRIPTION_MAX_BYTES))).toHaveLength(DESCRIPTION_MAX_BYTES);
    expect(normalizeDescription("a".repeat(DESCRIPTION_MAX_BYTES + 1))).toBeUndefined();
  });

  it("unifies line breaks and trims before counting", () => {
    expect(normalizeDescription("  첫 줄\r\n둘째 줄\r\n  ")).toBe("첫 줄\n둘째 줄");
    expect(normalizeDescription(`${"a".repeat(499)}\r\n${"a".repeat(500)}`)).toBeDefined();
  });

  it("keeps an empty description as an empty string", () => {
    expect(normalizeDescription("   ")).toBe("");
  });
});

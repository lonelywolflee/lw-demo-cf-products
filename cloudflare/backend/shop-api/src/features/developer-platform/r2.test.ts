import { describe, expect, it } from "vitest";
import { parseRange } from "./r2.ts";

describe("parseRange", () => {
  it("reads a closed range", () => {
    expect(parseRange("bytes=0-0", 10)).toEqual({ offset: 0, length: 1 });
    expect(parseRange("bytes=2-5", 10)).toEqual({ offset: 2, length: 4 });
  });
  it("reads an open-ended range to the last byte", () => {
    expect(parseRange("bytes=7-", 10)).toEqual({ offset: 7, length: 3 });
  });
  it("reads a suffix range", () => {
    expect(parseRange("bytes=-3", 10)).toEqual({ offset: 7, length: 3 });
    expect(parseRange("bytes=-50", 10)).toEqual({ offset: 0, length: 10 });
  });
  it("cuts the end at the object size", () => {
    expect(parseRange("bytes=8-99", 10)).toEqual({ offset: 8, length: 2 });
  });
  it("falls back to the whole object for anything else", () => {
    for (const header of [null, "bytes=-", "bytes=10-", "bytes=5-2", "bytes=-0", "bytes=0-1,3-4", "items=0-1"]) {
      expect(parseRange(header, 10)).toBeUndefined();
    }
    expect(parseRange("bytes=0-0", 0)).toBeUndefined();
  });
});

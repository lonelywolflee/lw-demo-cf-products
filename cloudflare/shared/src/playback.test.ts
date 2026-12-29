import { describe, expect, it } from "vitest";
import { isCountryBlocked, parseCountries, streamHost } from "./playback.ts";

describe("parseCountries", () => {
  it("normalizes case, separators, and duplicates", () => {
    expect(parseCountries(" kr, jp  KR")).toEqual(["KR", "JP"]);
  });
  it("treats empty input as no restriction", () => {
    expect(parseCountries("  ")).toEqual([]);
  });
  it("rejects anything that is not a two-letter code", () => {
    expect(parseCountries("KR, Korea")).toBeUndefined();
  });
});

describe("isCountryBlocked", () => {
  it("allows everyone when there is no restriction", () => {
    expect(isCountryBlocked([], undefined)).toBe(false);
  });
  it("blocks other and unknown countries when restricted", () => {
    expect(isCountryBlocked(["KR"], "KR")).toBe(false);
    expect(isCountryBlocked(["KR"], "US")).toBe(true);
    expect(isCountryBlocked(["KR"], undefined)).toBe(true);
  });
});

describe("streamHost", () => {
  it("returns the customer host of a real playback URL", () => {
    expect(streamHost("https://customer-abc.cloudflarestream.com/id/manifest/video.m3u8")).toBe("customer-abc.cloudflarestream.com");
  });
  it("ignores the local placeholder and anything that is not a Stream URL", () => {
    expect(streamHost("https://customer-placeholder.cloudflarestream.com/id/manifest/video.m3u8")).toBeUndefined();
    expect(streamHost("https://example.com/video.m3u8")).toBeUndefined();
    expect(streamHost("")).toBeUndefined();
  });
});

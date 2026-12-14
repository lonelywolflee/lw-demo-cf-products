import { describe, expect, it } from "vitest";
import { imageUrl, mediaUrl, toAbsolute } from "./media-url.ts";

describe("imageUrl", () => {
  it("builds a same-origin transformation URL and defaults to format=auto", () => {
    expect(imageUrl("", "/media/products/1/image.jpg", { width: 400, fit: "cover" })).toBe(
      "/cdn-cgi/image/width=400,fit=cover,format=auto/media/products/1/image.jpg",
    );
  });

  it("keeps an absolute source and clamps quality", () => {
    expect(imageUrl("https://shop.example", "https://media.example/a.png", { quality: 500, format: "webp" })).toBe(
      "https://shop.example/cdn-cgi/image/quality=100,format=webp/https://media.example/a.png",
    );
  });

  it("strips characters that would break the draw option", () => {
    expect(imageUrl("", "/a.jpg", { watermark: "DE(M)O,=" })).toContain("draw=((text=DEMO,");
  });
});

describe("mediaUrl", () => {
  it("builds a frame URL", () => {
    expect(mediaUrl("", "https://shop.example/media/v.mp4", { mode: "frame", time: 2, width: 400 })).toBe(
      "/cdn-cgi/media/mode=frame,time=2s,width=400/https://shop.example/media/v.mp4",
    );
  });

  it("clamps clip duration to the documented 60s limit and drops audio", () => {
    expect(
      mediaUrl("", "https://shop.example/media/v.mp4", { mode: "video", time: 0, duration: 90, audio: false }),
    ).toBe("/cdn-cgi/media/mode=video,time=0s,duration=60s,audio=false/https://shop.example/media/v.mp4");
  });

  it("sends fit=cover only when both width and height are set", () => {
    const source = "https://shop.example/media/v.mp4";
    expect(mediaUrl("", source, { mode: "frame", width: 480, height: 360, fit: "cover" })).toBe(
      `/cdn-cgi/media/mode=frame,width=480,height=360,fit=cover/${source}`,
    );
    expect(mediaUrl("", source, { mode: "frame", width: 480, fit: "cover" })).toBe(
      `/cdn-cgi/media/mode=frame,width=480/${source}`,
    );
  });

  it("rejects a relative source", () => {
    expect(() => mediaUrl("", "/media/v.mp4", { mode: "frame" })).toThrow();
  });
});

describe("toAbsolute", () => {
  it("resolves a path against an origin and leaves absolute URLs alone", () => {
    expect(toAbsolute("/media/v.mp4", "https://shop.example")).toBe("https://shop.example/media/v.mp4");
    expect(toAbsolute("https://media.example/v.mp4", "https://shop.example")).toBe("https://media.example/v.mp4");
  });
});

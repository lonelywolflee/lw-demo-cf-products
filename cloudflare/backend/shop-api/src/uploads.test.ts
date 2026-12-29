import { describe, expect, it } from "vitest";
import { fileError, isImageKey, isVideoKey, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, workerUploadError } from "./uploads.ts";

const id = "ed2afae9-45f8-418d-8b67-6d6a7051f7aa";
const other = "00000000-45f8-418d-8b67-6d6a7051f7aa";
const image = { name: "a.png", type: "image/png", size: 1 };
const video = { name: "v.mp4", type: "video/mp4", size: 1 };

describe("upload keys", () => {
  it("accepts only this solution's own keys", () => {
    expect(isImageKey(id, `products/${id}/image.png`)).toBe(true);
    expect(isImageKey(id, `products/${id}/image-0a1b2c3d.png`)).toBe(true);
    expect(isVideoKey(id, `videos/${id}/source.mp4`)).toBe(true);
    expect(isImageKey(id, `products/${other}/image.png`)).toBe(false);
    expect(isImageKey(id, `products/${id}/meta.json`)).toBe(false);
    expect(isImageKey(id, `products/${id}/image.png/x`)).toBe(false);
    expect(isVideoKey(id, `products/${id}/image.png`)).toBe(false);
  });
});

describe("fileError", () => {
  it("requires an image when registering", () => {
    expect(fileError(undefined, video)).toBe("image_required");
    expect(fileError({ ...image, type: "text/html" }, undefined)).toBe("image_required");
    expect(fileError(image, undefined)).toBeUndefined();
  });
  it("needs at least one file when replacing", () => {
    expect(fileError(undefined, undefined, false)).toBe("invalid_fields");
    expect(fileError(undefined, video, false)).toBeUndefined();
  });
  it("allows the size limit and rejects one byte more", () => {
    expect(fileError({ ...image, size: MAX_IMAGE_BYTES }, { ...video, size: MAX_VIDEO_BYTES })).toBeUndefined();
    expect(fileError({ ...image, size: MAX_IMAGE_BYTES + 1 }, undefined)).toBe("image_too_large");
    expect(fileError(image, { ...video, size: MAX_VIDEO_BYTES + 1 })).toBe("video_too_large");
    expect(fileError(image, { ...video, type: "image/png" })).toBe("invalid_video");
  });
});

describe("workerUploadError", () => {
  it("accepts images in the public bucket and videos in either", () => {
    expect(workerUploadError(false, `products/${id}/image.png`, 1)).toBeUndefined();
    expect(workerUploadError(false, `videos/${id}/source.mp4`, 1)).toBeUndefined();
    expect(workerUploadError(true, `videos/${id}/source.mp4`, MAX_VIDEO_BYTES)).toBeUndefined();
  });
  it("rejects other keys, images in the private bucket, and a missing length", () => {
    expect(workerUploadError(true, `products/${id}/image.png`, 1)).toBe(400);
    expect(workerUploadError(true, `products/${id}/meta.json`, 1)).toBe(400);
    expect(workerUploadError(false, "products/x/image.png", 1)).toBe(400);
    expect(workerUploadError(false, `products/${id}/image.png`, Number.NaN)).toBe(400);
    expect(workerUploadError(false, `products/${id}/image.png`, 0)).toBe(400);
  });
  it("rejects a file over its limit", () => {
    expect(workerUploadError(false, `products/${id}/image.png`, MAX_IMAGE_BYTES + 1)).toBe(413);
    expect(workerUploadError(false, `videos/${id}/source.mp4`, MAX_VIDEO_BYTES + 1)).toBe(413);
  });
});

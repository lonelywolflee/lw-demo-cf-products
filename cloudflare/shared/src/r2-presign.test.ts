import { describe, expect, it } from "vitest";
import { presignUrl, r2Credentials } from "./r2-presign.ts";

describe("r2Credentials", () => {
  it("is undefined unless every value is set", () => {
    expect(r2Credentials({ ACCOUNT_ID: "a", R2_ACCESS_KEY_ID: "k" })).toBeUndefined();
    expect(r2Credentials({ ACCOUNT_ID: "", R2_ACCESS_KEY_ID: "k", R2_SECRET_ACCESS_KEY: "s" })).toBeUndefined();
  });
});

describe("presignUrl", () => {
  it("signs in the query string against the account's S3 endpoint", async () => {
    const url = new URL(
      await presignUrl({ accountId: "acct", accessKeyId: "key", secretAccessKey: "secret" }, "bucket", "PUT", "videos/1/source file.mp4", 300),
    );
    expect(url.host).toBe("acct.r2.cloudflarestorage.com");
    expect(url.pathname).toBe("/bucket/videos/1/source%20file.mp4");
    expect(url.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/);
    expect(url.searchParams.get("X-Amz-Credential")).toContain("key/");
    expect(url.search).not.toContain("secret");
  });
});

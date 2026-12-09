import { categories, features } from "@demo/shared";
import { Hono } from "hono";
import { isBucketId, type AppEnv } from "./env.ts";
import { bucketSummary, presignDownload, setStorageClass } from "./features/developer-platform/r2.ts";
import { listVideos, streamAnalytics } from "./features/developer-platform/stream.ts";
import { isAllowed, probe } from "./probe.ts";

// 이 Worker는 버킷을 바꾸는 API를 가진 관리 화면이다. 배포할 때는 Access 뒤에 둔다 (sase-ztna/access-console).
const app = new Hono<{ Bindings: AppEnv }>();

app.get("/api/config", (c) =>
  c.json({ shopOrigin: c.env.SHOP_ORIGIN, mediaBaseUrl: c.env.MEDIA_BASE_URL, categories, features }),
);

app.get("/api/developer-platform/r2/summary", async (c) => c.json(await bucketSummary(c.env)));

app.get("/api/developer-platform/r2/presign", async (c) => {
  const bucket = c.req.query("bucket");
  const key = c.req.query("key");
  if (!isBucketId(bucket) || !key) return c.json({ error: "invalid_fields" }, 400);
  const result = await presignDownload(c.env, bucket, key);
  if (result.ok) return c.json(result);
  return c.json({ error: result.error }, result.error === "not_found" ? 404 : 501);
});

app.post("/api/developer-platform/r2/storage-class", async (c) => {
  const body = await c.req.json<{ bucket?: unknown; key?: unknown; storageClass?: unknown }>().catch(() => undefined);
  const storageClass = body?.storageClass;
  if (!body || !isBucketId(body.bucket) || typeof body.key !== "string") return c.json({ error: "invalid_fields" }, 400);
  if (storageClass !== "Standard" && storageClass !== "InfrequentAccess") return c.json({ error: "invalid_fields" }, 400);
  const changed = await setStorageClass(c.env, body.bucket, body.key, storageClass);
  return changed ? c.json({ ok: true }) : c.json({ error: "not_found" }, 404);
});

app.get("/api/developer-platform/stream/videos", async (c) => {
  try {
    return c.json(await listVideos(c.env.STREAM));
  } catch (error) {
    console.warn("Stream list failed", error);
    return c.json({ error: "stream_unavailable" }, 502);
  }
});

app.get("/api/developer-platform/stream/analytics", async (c) => c.json(await streamAnalytics(c.env)));

app.get("/api/probe", async (c) => {
  let target: URL;
  try {
    target = new URL(c.req.query("url") ?? "");
  } catch {
    return c.json({ error: "invalid_url" }, 400);
  }
  if (!isAllowed(target, [c.env.SHOP_ORIGIN, c.env.MEDIA_BASE_URL])) return c.json({ error: "origin_not_allowed" }, 403);
  try {
    return c.json(await probe(target, c.req.query("accept")));
  } catch (error) {
    console.warn("Probe failed", target.toString(), error);
    return c.json({ error: "fetch_failed" }, 502);
  }
});

export default app;

import { normalizeDescription, parseCountries } from "@demo/shared";
import { Hono } from "hono";
import type { AppEnv } from "./env.ts";
import { MEDIA_PREFIX, mediaUrlFor, putMedia, serveMedia } from "./features/developer-platform/r2.ts";
import { registerVideo, removeVideo, type PlaybackPolicy } from "./features/developer-platform/stream.ts";
import { deleteProduct, getProduct, listProducts, saveProduct, toProduct, type ProductRecord } from "./products.ts";
import {
  extension,
  fileError,
  imageKeyFor,
  isImageKey,
  isVideoKey,
  planUpload,
  UUID,
  verifyUploaded,
  videoKeyFor,
  type FileInfo,
} from "./uploads.ts";

const NAME_MAX_LENGTH = 80;
const validName = (name: string) => name !== "" && name.length <= NAME_MAX_LENGTH;
const validPrice = (price: number) => Number.isFinite(price) && price >= 0;

const app = new Hono<{ Bindings: AppEnv }>();

/** Cloudflare가 판별한 요청 국가. 로컬에서는 없을 수 있다. */
const viewerCountry = (request: Request): string | undefined => (request.cf as { country?: string } | undefined)?.country;

app.get("/api/products", async (c) => {
  const records = await listProducts(c.env.PRIVATE);
  return c.json(await Promise.all(records.map((r) => toProduct(c.env, r))));
});

app.get("/api/products/:id", async (c) => {
  const record = await getProduct(c.env.PRIVATE, c.req.param("id"));
  if (!record) return c.json({ error: "not_found" }, 404);
  const product = await toProduct(c.env, record, { country: viewerCountry(c.req.raw) });
  if (record.ingestToken && product.stream?.ready) {
    // 인코딩이 끝났으므로 원본을 가져갈 수 있는 주소를 닫는다.
    delete record.ingestToken;
    await saveProduct(c.env.PRIVATE, record);
  }
  return c.json(product);
});

// /api/seller/* 는 판매자만 쓰는 API다. 배포 환경에서는 Access(sase-ztna/access-admin)가 이 경로를 보호한다.

/** 판매자 로그인 여부를 알려준다. 로그인하지 않았으면 Access가 이 요청을 로그인 화면으로 돌려보낸다. */
app.get("/api/seller/session", (c) => c.json({ email: c.req.header("cf-access-authenticated-user-email") ?? null }));

/** 브라우저를 이 주소로 보내면 Access 로그인을 거친 뒤 파트너 관리 화면으로 돌아온다. */
app.get("/api/seller/login", (c) => c.redirect("/#/sell"));

/** 업로드 방법을 정한다. R2 API 키가 있으면 Presigned URL을 돌려준다. */
app.post("/api/seller/uploads", async (c) => {
  const body = await c.req.json<{ signed?: boolean; image?: FileInfo; video?: FileInfo }>().catch(() => undefined);
  if (!body) return c.json({ error: "invalid_fields" }, 400);
  const error = fileError(body.image, body.video);
  if (error) return c.json({ error }, error.endsWith("_too_large") ? 413 : 400);
  return c.json(await planUpload(c.env, body.signed === true, body.image!, body.video));
});

app.post("/api/seller/products", async (c) => {
  const form = await c.req.formData();
  const name = String(form.get("name") ?? "").trim();
  const price = Number(form.get("price"));
  if (!validName(name) || !validPrice(price)) return c.json({ error: "invalid_fields" }, 400);
  const description = normalizeDescription(String(form.get("description") ?? ""));
  if (description === undefined) return c.json({ error: "description_too_long" }, 400);

  const countries = parseCountries(String(form.get("countries") ?? ""));
  if (!countries) return c.json({ error: "invalid_countries" }, 400);
  // 국가 제한은 서명 토큰으로 강제하므로, 국가를 지정하면 서명 재생이 된다.
  const playback: PlaybackPolicy = { signed: form.get("signed") === "on" || countries.length > 0, allowedCountries: countries };
  const videoBucket = playback.signed ? c.env.PRIVATE : c.env.MEDIA;

  let id: string;
  let imageKey: string;
  let videoKey: string | undefined;

  const directId = form.get("productId");
  if (typeof directId === "string") {
    // 브라우저가 Presigned URL로 이미 올렸다. 키와 객체를 확인만 한다.
    id = directId;
    imageKey = String(form.get("imageKey") ?? "");
    const rawVideoKey = form.get("videoKey");
    videoKey = typeof rawVideoKey === "string" && rawVideoKey !== "" ? rawVideoKey : undefined;
    if (!UUID.test(id) || !isImageKey(id, imageKey) || (videoKey && !isVideoKey(id, videoKey))) {
      return c.json({ error: "invalid_fields" }, 400);
    }
    if (await getProduct(c.env.PRIVATE, id)) return c.json({ error: "invalid_fields" }, 409);
    const error =
      (await verifyUploaded(c.env.MEDIA, imageKey, "image")) ?? (videoKey && (await verifyUploaded(videoBucket, videoKey, "video")));
    if (error) return c.json({ error }, 400);
  } else {
    const image = form.get("image");
    const rawVideo = form.get("video");
    const video = rawVideo instanceof File && rawVideo.size > 0 ? rawVideo : undefined;
    const error = fileError(image instanceof File ? image : undefined, video);
    if (error) return c.json({ error }, error.endsWith("_too_large") ? 413 : 400);
    id = crypto.randomUUID();
    imageKey = imageKeyFor(id, extension((image as File).name, "jpg"));
    await putMedia(c.env.MEDIA, imageKey, image as File);
    if (video) {
      videoKey = videoKeyFor(id, extension(video.name, "mp4"));
      await putMedia(videoBucket, videoKey, video);
    }
  }

  const record: ProductRecord = { id, name, description, price, createdAt: new Date().toISOString(), imageKey, videoKey, playback };
  if (videoKey) {
    let source = mediaUrlFor(c.env.MEDIA_BASE_URL, videoKey);
    if (playback.signed) {
      record.ingestToken = crypto.randomUUID();
      source = `/api/ingest/${id}/${record.ingestToken}`;
      // Stream이 가져가기 전에 주소가 유효해야 하므로 먼저 저장한다.
      await saveProduct(c.env.PRIVATE, record);
    }
    record.streamId = await registerVideo(c.env.STREAM, new URL(source, c.req.url).toString(), name, playback);
  }
  await saveProduct(c.env.PRIVATE, record);
  return c.json(await toProduct(c.env, record, { country: viewerCountry(c.req.raw) }), 201);
});

/** 이름, 가격, 설명을 고친다. 이미지와 영상은 바꾸지 않는다. 바꾸려면 지우고 다시 등록한다. */
app.patch("/api/seller/products/:id", async (c) => {
  const record = await getProduct(c.env.PRIVATE, c.req.param("id"));
  if (!record) return c.json({ error: "not_found" }, 404);
  const body = await c.req.json<{ name?: unknown; price?: unknown; description?: unknown }>().catch(() => undefined);
  if (!body) return c.json({ error: "invalid_fields" }, 400);

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const price = typeof body.price === "number" ? body.price : Number.NaN;
  if (!validName(name) || !validPrice(price)) return c.json({ error: "invalid_fields" }, 400);
  const description = normalizeDescription(typeof body.description === "string" ? body.description : "");
  if (description === undefined) return c.json({ error: "description_too_long" }, 400);

  const updated: ProductRecord = { ...record, name, price, description };
  await saveProduct(c.env.PRIVATE, updated);
  return c.json(await toProduct(c.env, updated));
});

/** 솔루션과 그 파일을 지운다: Stream의 영상, R2의 이미지와 영상 원본, 메타데이터. */
app.delete("/api/seller/products/:id", async (c) => {
  const record = await getProduct(c.env.PRIVATE, c.req.param("id"));
  if (!record) return c.json({ error: "not_found" }, 404);
  const streamRemoved = record.streamId ? await removeVideo(c.env.STREAM, record.streamId) : true;
  await deleteProduct(c.env, record);
  return c.json({ id: record.id, streamRemoved });
});

/** Stream이 비공개 원본을 가져가는 주소. 상품에 저장된 일회용 값이 맞을 때만 내준다. */
app.on(["GET", "HEAD"], "/api/ingest/:id/:token", async (c) => {
  const record = await getProduct(c.env.PRIVATE, c.req.param("id"));
  if (!record?.videoKey || !record.ingestToken || record.ingestToken !== c.req.param("token")) return c.notFound();
  return serveMedia(c.env.PRIVATE, c.req.raw, record.videoKey);
});

/** 공개 버킷만 제공한다. */
app.on(["GET", "HEAD"], `${MEDIA_PREFIX}*`, (c) => {
  const key = decodeURIComponent(new URL(c.req.url).pathname.slice(MEDIA_PREFIX.length));
  if (!key) return c.notFound();
  return serveMedia(c.env.MEDIA, c.req.raw, key);
});

export default app;

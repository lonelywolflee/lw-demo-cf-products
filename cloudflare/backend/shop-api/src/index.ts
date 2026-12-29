import { normalizeDescription, parseCountries } from "@demo/shared";
import { Hono } from "hono";
import type { AppEnv } from "./env.ts";
import { MEDIA_PREFIX, mediaUrlFor, moveObject, putMedia, serveMedia } from "./features/developer-platform/r2.ts";
import { isReady, registerVideo, removeVideo, setSigned, type PlaybackPolicy } from "./features/developer-platform/stream.ts";
import { deleteProduct, getProduct, listProducts, saveProduct, toProduct, type ProductRecord } from "./products.ts";
import {
  extension,
  fileError,
  imageKeyFor,
  isImageKey,
  isVideoKey,
  newRevision,
  planUpload,
  UUID,
  verifyUploaded,
  videoKeyFor,
  type FileInfo,
} from "./uploads.ts";

const NAME_MAX_LENGTH = 80;
const validName = (name: string) => name !== "" && name.length <= NAME_MAX_LENGTH;
const validPrice = (price: number) => Number.isFinite(price) && price >= 0;

/** 국가 제한은 서명 토큰으로 강제하므로, 국가를 지정하면 서명 재생이 된다. 국가 형식이 틀리면 undefined. */
function playbackPolicy(signed: boolean, countriesInput: string): PlaybackPolicy | undefined {
  const countries = parseCountries(countriesInput);
  return countries && { signed: signed || countries.length > 0, allowedCountries: countries };
}

/**
 * record.videoKey의 원본을 Stream에 등록하고 저장한다.
 * 비공개 원본은 Stream이 가져갈 수 있도록 일회용 주소를 만든다.
 */
async function registerStream(env: AppEnv, requestUrl: string, record: ProductRecord): Promise<void> {
  if (!record.videoKey) return;
  let source = mediaUrlFor(env.MEDIA_BASE_URL, record.videoKey);
  if (record.playback.signed) {
    record.ingestToken = crypto.randomUUID();
    source = `/api/ingest/${record.id}/${record.ingestToken}`;
    // Stream이 가져가기 전에 주소가 유효해야 하므로 먼저 저장한다.
    await saveProduct(env.PRIVATE, record);
  }
  record.streamId = await registerVideo(env.STREAM, new URL(source, requestUrl).toString(), record.name, record.playback);
  await saveProduct(env.PRIVATE, record);
}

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
  const body = await c.req
    .json<{ signed?: boolean; image?: FileInfo; video?: FileInfo; productId?: string }>()
    .catch(() => undefined);
  if (!body) return c.json({ error: "invalid_fields" }, 400);

  if (body.productId !== undefined) {
    // 등록된 솔루션의 파일 교체. 영상이 갈 버킷은 요청이 아니라 저장된 재생 제한으로 정한다.
    const record = UUID.test(body.productId) ? await getProduct(c.env.PRIVATE, body.productId) : undefined;
    if (!record) return c.json({ error: "not_found" }, 404);
    const error = fileError(body.image, body.video, false);
    if (error) return c.json({ error }, error.endsWith("_too_large") ? 413 : 400);
    const existing = { id: record.id, revision: newRevision() };
    return c.json(await planUpload(c.env, record.playback.signed, body.image, body.video, existing));
  }

  const error = fileError(body.image, body.video);
  if (error) return c.json({ error }, error.endsWith("_too_large") ? 413 : 400);
  return c.json(await planUpload(c.env, body.signed === true, body.image, body.video));
});

app.post("/api/seller/products", async (c) => {
  const form = await c.req.formData();
  const name = String(form.get("name") ?? "").trim();
  const price = Number(form.get("price"));
  if (!validName(name) || !validPrice(price)) return c.json({ error: "invalid_fields" }, 400);
  const description = normalizeDescription(String(form.get("description") ?? ""));
  if (description === undefined) return c.json({ error: "description_too_long" }, 400);

  const playback = playbackPolicy(form.get("signed") === "on", String(form.get("countries") ?? ""));
  if (!playback) return c.json({ error: "invalid_countries" }, 400);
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
  if (videoKey) await registerStream(c.env, c.req.url, record);
  else await saveProduct(c.env.PRIVATE, record);
  return c.json(await toProduct(c.env, record, { country: viewerCountry(c.req.raw) }), 201);
});

/**
 * 이름, 가격, 설명, 재생 제한을 고친다. 파일 교체는 PUT /api/seller/products/:id/media로 한다.
 * signed와 countries를 보내지 않으면 재생 제한은 그대로 둔다.
 */
app.patch("/api/seller/products/:id", async (c) => {
  const record = await getProduct(c.env.PRIVATE, c.req.param("id"));
  if (!record) return c.json({ error: "not_found" }, 404);
  const body = await c.req
    .json<{ name?: unknown; price?: unknown; description?: unknown; signed?: unknown; countries?: unknown }>()
    .catch(() => undefined);
  if (!body) return c.json({ error: "invalid_fields" }, 400);

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const price = typeof body.price === "number" ? body.price : Number.NaN;
  if (!validName(name) || !validPrice(price)) return c.json({ error: "invalid_fields" }, 400);
  const description = normalizeDescription(typeof body.description === "string" ? body.description : "");
  if (description === undefined) return c.json({ error: "description_too_long" }, 400);

  let playback = record.playback;
  if (body.signed !== undefined || body.countries !== undefined) {
    const next = playbackPolicy(
      typeof body.signed === "boolean" ? body.signed : record.playback.signed,
      typeof body.countries === "string" ? body.countries : record.playback.allowedCountries.join(","),
    );
    if (!next) return c.json({ error: "invalid_countries" }, 400);
    playback = next;
  }

  const updated: ProductRecord = { ...record, name, price, description, playback };
  if (playback.signed !== record.playback.signed && record.videoKey) {
    // 서명 재생을 켜거나 끈다: Stream의 설정을 바꾸고, 원본을 공개 버킷과 비공개 버킷 사이로 옮긴다.
    if (record.ingestToken && record.streamId) {
      // Stream이 아직 비공개 원본을 가져가는 중일 수 있다. 그동안 원본을 옮기면 인코딩이 실패한다.
      if ((await isReady(c.env.STREAM, record.streamId)) === false) return c.json({ error: "video_encoding" }, 409);
    }
    if (record.streamId && !(await setSigned(c.env.STREAM, record.streamId, playback.signed))) {
      return c.json({ error: "stream_update_failed" }, 502);
    }
    const [from, to] = playback.signed ? [c.env.MEDIA, c.env.PRIVATE] : [c.env.PRIVATE, c.env.MEDIA];
    try {
      await moveObject(from, to, record.videoKey);
    } catch (error) {
      // 저장된 정보와 Stream의 설정이 어긋나면 재생되지 않으므로 Stream을 되돌린다.
      if (record.streamId) await setSigned(c.env.STREAM, record.streamId, record.playback.signed);
      throw error;
    }
    delete updated.ingestToken;
  }
  await saveProduct(c.env.PRIVATE, updated);
  return c.json(await toProduct(c.env, updated));
});

/**
 * 이미지나 영상을 다른 파일로 바꾼다. 영상이 없던 솔루션에 영상을 더할 수도 있다.
 * 새 파일은 새 키에 올리고, 저장이 끝난 뒤에 이전 파일과 Stream의 이전 영상을 지운다.
 */
app.put("/api/seller/products/:id/media", async (c) => {
  const record = await getProduct(c.env.PRIVATE, c.req.param("id"));
  if (!record) return c.json({ error: "not_found" }, 404);
  const form = await c.req.formData();
  const videoBucket = record.playback.signed ? c.env.PRIVATE : c.env.MEDIA;
  const { id } = record;

  let imageKey: string | undefined;
  let videoKey: string | undefined;
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" && value !== "" ? value : undefined;
  };
  const file = (name: string) => {
    const value = form.get(name);
    return value instanceof File && value.size > 0 ? value : undefined;
  };

  if (text("imageKey") || text("videoKey")) {
    // 브라우저가 Presigned URL로 이미 올렸다. 키와 객체를 확인만 한다.
    imageKey = text("imageKey");
    videoKey = text("videoKey");
    const keysOk =
      (!imageKey || (isImageKey(id, imageKey) && imageKey !== record.imageKey)) &&
      (!videoKey || (isVideoKey(id, videoKey) && videoKey !== record.videoKey));
    if (!keysOk) return c.json({ error: "invalid_fields" }, 400);
    const error =
      (imageKey && (await verifyUploaded(c.env.MEDIA, imageKey, "image"))) ||
      (videoKey && (await verifyUploaded(videoBucket, videoKey, "video")));
    if (error) return c.json({ error }, 400);
  } else {
    const image = file("image");
    const video = file("video");
    const error = fileError(image, video, false);
    if (error) return c.json({ error }, error.endsWith("_too_large") ? 413 : 400);
    const revision = newRevision();
    if (image) {
      imageKey = imageKeyFor(id, extension(image.name, "jpg"), revision);
      await putMedia(c.env.MEDIA, imageKey, image);
    }
    if (video) {
      videoKey = videoKeyFor(id, extension(video.name, "mp4"), revision);
      await putMedia(videoBucket, videoKey, video);
    }
  }

  const old = { imageKey: record.imageKey, videoKey: record.videoKey, streamId: record.streamId };
  if (imageKey) record.imageKey = imageKey;
  if (videoKey) {
    record.videoKey = videoKey;
    record.streamId = undefined;
    delete record.ingestToken;
    await registerStream(c.env, c.req.url, record);
  } else {
    await saveProduct(c.env.PRIVATE, record);
  }

  // 새 파일이 저장된 뒤에 이전 것을 지운다. 여기서 실패해도 솔루션은 새 파일을 가리킨다.
  let streamRemoved = true;
  if (imageKey) await c.env.MEDIA.delete(old.imageKey);
  if (videoKey) {
    if (old.videoKey) await videoBucket.delete(old.videoKey);
    if (old.streamId) streamRemoved = await removeVideo(c.env.STREAM, old.streamId);
  }
  return c.json({ product: await toProduct(c.env, record), streamRemoved });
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

/**
 * 공개 버킷만 제공한다. 미디어 도메인이 없는 로컬 개발용이다.
 * 미디어 도메인이 있으면 닫는다. 업로드된 파일(SVG 등)이 shop의 origin에서 열리면 안 된다.
 */
app.on(["GET", "HEAD"], `${MEDIA_PREFIX}*`, (c) => {
  if (c.env.MEDIA_BASE_URL) return c.notFound();
  let key: string;
  try {
    key = decodeURIComponent(new URL(c.req.url).pathname.slice(MEDIA_PREFIX.length));
  } catch {
    return c.notFound();
  }
  if (!key) return c.notFound();
  return serveMedia(c.env.MEDIA, c.req.raw, key);
});

export default app;

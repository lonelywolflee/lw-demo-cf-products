import type { Product, UploadPlan, UploadTarget } from "@demo/shared";

export class ApiError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

async function json<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new ApiError(body.error ?? `http_${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const listProducts = () => fetch("/api/products").then((r) => json<Product[]>(r));
export const getProduct = (id: string) => fetch(`/api/products/${id}`).then((r) => json<Product>(r));
const createProduct = (form: FormData) =>
  fetch("/api/seller/products", { method: "POST", body: form }).then((r) => json<Product>(r));

export type ProductEdit = { name: string; price: number; description: string; signed: boolean; countries: string };
/** 이름, 가격, 설명, 재생 제한을 고친다. 파일은 replaceMedia로 바꾼다. */
export const updateProduct = (id: string, edit: ProductEdit) =>
  fetch(`/api/seller/products/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(edit),
  }).then((r) => json<Product>(r));
/** 솔루션과 그 이미지, 영상 원본, Stream의 영상을 지운다. */
export const deleteProduct = (id: string) =>
  fetch(`/api/seller/products/${id}`, { method: "DELETE" }).then((r) => json<{ id: string; streamRemoved: boolean }>(r));

type FileInfo = { name: string; type: string; size: number };
const info = (file: File): FileInfo => ({ name: file.name, type: file.type, size: file.size });

/** @param productId 등록된 솔루션의 파일을 교체할 때 그 id */
const planUpload = (signed: boolean, image: File | undefined, video: File | undefined, productId?: string) =>
  fetch("/api/seller/uploads", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ signed, image: image && info(image), video: video && info(video), productId }),
  }).then((r) => json<UploadPlan>(r));

/** developer-platform/r2: Presigned URL로 브라우저에서 R2로 바로 올린다. */
async function putDirect(target: UploadTarget, file: File): Promise<void> {
  const response = await fetch(target.url, { method: "PUT", headers: { "content-type": file.type }, body: file });
  if (!response.ok) throw new ApiError("upload_failed");
}

/**
 * 상품을 등록한다. R2 API 키가 설정된 환경에서는 파일을 R2로 직접 올리고 키만 API에 넘긴다.
 * 그렇지 않으면 파일을 폼에 담아 Worker로 보낸다.
 * @returns 등록된 상품과 직접 업로드 여부
 */
export async function registerProduct(form: FormData): Promise<{ product: Product; direct: boolean }> {
  const image = form.get("image");
  const rawVideo = form.get("video");
  const video = rawVideo instanceof File && rawVideo.size > 0 ? rawVideo : undefined;
  if (!(image instanceof File) || image.size === 0) throw new ApiError("image_required");
  const signed = form.get("signed") === "on" || String(form.get("countries") ?? "").trim() !== "";

  const plan = await planUpload(signed, image, video);
  if (!plan.direct) return { product: await createProduct(form), direct: false };
  if (!plan.image) throw new ApiError("upload_failed");

  await Promise.all([putDirect(plan.image, image), plan.video && video ? putDirect(plan.video, video) : undefined]);
  const direct = new FormData();
  for (const name of ["name", "description", "price", "signed", "countries"]) {
    const value = form.get(name);
    if (typeof value === "string") direct.set(name, value);
  }
  direct.set("productId", plan.productId);
  direct.set("imageKey", plan.image.key);
  if (plan.video && video) direct.set("videoKey", plan.video.key);
  return { product: await createProduct(direct), direct: true };
}

/**
 * 등록된 솔루션의 이미지나 영상을 다른 파일로 바꾼다. 올리는 방법은 등록할 때와 같다.
 * @returns streamRemoved가 false면 Stream의 이전 영상을 지우지 못한 것이다
 */
export async function replaceMedia(
  id: string,
  image: File | undefined,
  video: File | undefined,
): Promise<{ product: Product; streamRemoved: boolean }> {
  const plan = await planUpload(false, image, video, id);
  const form = new FormData();
  if (!plan.direct) {
    if (image) form.set("image", image);
    if (video) form.set("video", video);
  } else {
    await Promise.all([
      plan.image && image ? putDirect(plan.image, image) : undefined,
      plan.video && video ? putDirect(plan.video, video) : undefined,
    ]);
    if (plan.image && image) form.set("imageKey", plan.image.key);
    if (plan.video && video) form.set("videoKey", plan.video.key);
  }
  return fetch(`/api/seller/products/${id}/media`, { method: "PUT", body: form }).then((r) =>
    json<{ product: Product; streamRemoved: boolean }>(r),
  );
}

/**
 * 판매자로 로그인했는지 확인한다. 배포 환경에서는 Access가 /api/seller/ 를 보호하므로
 * 로그인하지 않았으면 요청이 로그인 화면으로 리다이렉트된다.
 */
export async function sellerSession(): Promise<{ signedIn: boolean; email?: string }> {
  try {
    const response = await fetch("/api/seller/session", { redirect: "manual" });
    if (!response.ok) return { signedIn: false };
    const body = (await response.json()) as { email: string | null };
    return { signedIn: true, email: body.email ?? undefined };
  } catch {
    return { signedIn: false };
  }
}
export const SELLER_LOGIN_URL = "/api/seller/login";

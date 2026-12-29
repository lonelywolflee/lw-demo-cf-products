import { DESCRIPTION_MAX_BYTES, normalizeDescription, utf8Bytes, type Product } from "@demo/shared";
import { useState, type FormEvent } from "react";
import {
  deleteProduct,
  listProducts,
  registerProduct,
  replaceMedia,
  SELLER_LOGIN_URL,
  sellerSession,
  updateProduct,
} from "../api.ts";
import { useLoad } from "../hooks.ts";
import { TransformedImage } from "../media.tsx";
import { errorText, t } from "../strings.ts";

const NAME_MAX_LENGTH = 80;
const errorMessage = (e: unknown, fallback: string) => errorText[e instanceof Error ? e.message : ""] ?? fallback;

/** 파트너 관리: 등록된 솔루션 목록에서 등록, 수정, 삭제를 한다. 로그인한 파트너는 모든 솔루션을 관리할 수 있다. */
export function Sell() {
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState<string>();
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<{ product: Product; direct: boolean }>();
  const solutions = useLoad(listProducts, [version]);
  const session = useLoad(sellerSession, []);
  const reload = (message?: string) => {
    setNotice(message);
    setVersion((v) => v + 1);
  };

  if (session.state !== "ready") return <p className="page wrap muted" role="status">{t.loading}</p>;
  if (!session.data.signedIn) {
    return (
      <section className="page wrap sell">
        <h1>{t.sellTitle}</h1>
        <p className="lead">{t.sellLoginHint}</p>
        <a className="button primary" href={SELLER_LOGIN_URL}>
          {t.sellLogin}
        </a>
      </section>
    );
  }

  return (
    <section className="page wrap sell">
      <h1>{t.sellTitle}</h1>
      <p className="lead">{t.sellHint}</p>
      {session.data.email && <p className="muted">{t.sellSignedInAs(session.data.email)}</p>}
      <section className="manage">
        <div className="manage-bar">
          <h2>
            {t.manageTitle}
            {solutions.state === "ready" && <span className="meta">{t.manageCount(solutions.data.length)}</span>}
          </h2>
          {!creating && (
            <button
              className="button primary"
              type="button"
              onClick={() => {
                setCreated(undefined);
                setCreating(true);
              }}
            >
              {t.manageNew}
            </button>
          )}
        </div>
        {creating && (
          <CreateForm
            onCancel={() => setCreating(false)}
            onCreated={(result) => {
              setCreating(false);
              setCreated(result);
              reload();
            }}
          />
        )}
        {created && (
          <p className="notice" role="status">
            <span>{t.sellCreated(created.product.name, created.direct)}</span>
            <a className="link" href={`#/solutions/${created.product.id}`}>
              {t.manageView}
            </a>
          </p>
        )}
        {notice && <p className="error" role="alert">{notice}</p>}
        {solutions.state === "loading" && <p className="muted" role="status">{t.loading}</p>}
        {solutions.state === "error" && <p className="error" role="alert">{t.loadFailed}</p>}
        {solutions.state === "ready" && solutions.data.length === 0 && !creating && <p className="muted">{t.manageEmpty}</p>}
        {solutions.state === "ready" && solutions.data.length > 0 && (
          <ul className="manage-list">
            {solutions.data.map((p) => (
              <ManageItem key={p.id} product={p} onChanged={reload} />
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

function CreateForm({
  onCreated,
  onCancel,
}: {
  onCreated: (result: { product: Product; direct: boolean }) => void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [description, setDescription] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (normalizeDescription(description) === undefined) {
      setError(errorText.description_too_long);
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      onCreated(await registerProduct(new FormData(event.currentTarget)));
    } catch (e) {
      setError(errorMessage(e, t.submitFailed));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h3>{t.sellFormTitle}</h3>
      <label>
        {t.fieldName}
        <input name="name" required maxLength={NAME_MAX_LENGTH} />
      </label>
      <DescriptionField value={description} onChange={setDescription} />
      <label>
        {t.fieldPrice}
        <input name="price" type="number" min={0} step={100} required />
      </label>
      <label>
        {t.fieldImage}
        <input name="image" type="file" accept="image/*" required />
      </label>
      <label>
        {t.fieldVideo}
        <input name="video" type="file" accept="video/mp4" />
      </label>
      <fieldset>
        <legend>{t.playbackTitle}</legend>
        <label className="check">
          <input name="signed" type="checkbox" />
          {t.fieldSigned}
        </label>
        <label>
          {t.fieldCountries}
          <input name="countries" placeholder="KR, JP" maxLength={60} />
        </label>
        <p className="muted">{t.playbackHint}</p>
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="button primary" type="submit" disabled={busy}>
          {busy ? t.submitting : t.submit}
        </button>
        <button className="button" type="button" onClick={onCancel} disabled={busy}>
          {t.manageCancel}
        </button>
      </div>
    </form>
  );
}

/** 설명 입력. 길이를 글자 수가 아니라 서버와 같은 UTF-8 바이트 수로 센다. */
function DescriptionField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const used = utf8Bytes(value.replace(/\r\n?/g, "\n").trim());
  return (
    <label>
      {t.fieldDescription}
      <textarea name="description" value={value} onChange={(e) => onChange(e.target.value)} rows={5} />
      <span className="field-note">
        <span>{t.descriptionHint(DESCRIPTION_MAX_BYTES)}</span>
        <span className={used > DESCRIPTION_MAX_BYTES ? "count over" : "count"} aria-live="polite">
          {t.descriptionCount(used, DESCRIPTION_MAX_BYTES)}
        </span>
      </span>
    </label>
  );
}

function ManageItem({ product, onChanged }: { product: Product; onChanged: (message?: string) => void }) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [description, setDescription] = useState(product.description);

  const close = () => {
    setMode("view");
    setError(undefined);
    setDescription(product.description);
  };

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const normalized = normalizeDescription(description);
    if (normalized === undefined) {
      setError(errorText.description_too_long);
      return;
    }
    const picked = (name: string) => {
      const value = form.get(name);
      return value instanceof File && value.size > 0 ? value : undefined;
    };
    const image = picked("image");
    const video = picked("video");
    setBusy(true);
    setError(undefined);
    try {
      // 재생 제한을 먼저 저장한다. 새 영상은 그 제한에 맞는 버킷으로 올라간다.
      await updateProduct(product.id, {
        name: String(form.get("name") ?? ""),
        price: Number(form.get("price")),
        description: normalized,
        signed: form.get("signed") === "on",
        countries: String(form.get("countries") ?? ""),
      });
    } catch (e) {
      setError(errorMessage(e, t.manageSaveFailed));
      setBusy(false);
      return;
    }
    if (!image && !video) return onChanged();
    try {
      const result = await replaceMedia(product.id, image, video);
      onChanged(result.streamRemoved ? undefined : t.manageStreamLeft);
    } catch (e) {
      setError(`${t.manageMediaFailed}: ${errorMessage(e, t.manageSaveFailed)}`);
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError(undefined);
    try {
      const result = await deleteProduct(product.id);
      onChanged(result.streamRemoved ? undefined : t.manageStreamLeft);
    } catch (e) {
      setError(errorMessage(e, t.manageDeleteFailed));
      setBusy(false);
    }
  }

  return (
    <li>
      <div className="manage-row">
        <div className="manage-info">
          <span className="manage-thumb">
            <TransformedImage src={product.imageUrl} alt="" widths={[160, 320]} sizes="80px" />
          </span>
          <div>
            <strong>{product.name}</strong>
            <span className="meta">
              {t.virtualPrice(product.price)} · {t.manageRegistered(new Date(product.createdAt))}
            </span>
            <span className="manage-tags">
              <span>{product.hasVideo ? t.manageHasVideo : t.manageNoVideo}</span>
              {product.hasVideo && product.playback.signed && <span>{t.signedBadge}</span>}
              {product.hasVideo && product.playback.allowedCountries.length > 0 && (
                <span>{t.allowedCountries(product.playback.allowedCountries)}</span>
              )}
            </span>
          </div>
        </div>
        {mode === "view" && (
          <div className="actions">
            <a className="button small" href={`#/solutions/${product.id}`}>
              {t.manageView}
            </a>
            <button className="button small" type="button" onClick={() => setMode("edit")}>
              {t.manageEdit}
            </button>
            <button className="button small danger" type="button" onClick={() => setMode("delete")}>
              {t.manageDelete}
            </button>
          </div>
        )}
      </div>
      {mode === "edit" && (
        <form onSubmit={save}>
          <label>
            {t.fieldName}
            <input name="name" required maxLength={NAME_MAX_LENGTH} defaultValue={product.name} />
          </label>
          <DescriptionField value={description} onChange={setDescription} />
          <label>
            {t.fieldPrice}
            <input name="price" type="number" min={0} step={100} required defaultValue={product.price} />
          </label>
          <label>
            {t.fieldNewImage}
            <input name="image" type="file" accept="image/*" />
          </label>
          <label>
            {t.fieldNewVideo(product.hasVideo)}
            <input name="video" type="file" accept="video/mp4" />
            {product.hasVideo && <span className="field-note">{t.newVideoHint}</span>}
          </label>
          <fieldset>
            <legend>{t.playbackTitle}</legend>
            <label className="check">
              <input name="signed" type="checkbox" defaultChecked={product.playback.signed} />
              {t.fieldSigned}
            </label>
            <label>
              {t.fieldCountries}
              <input name="countries" placeholder="KR, JP" maxLength={60} defaultValue={product.playback.allowedCountries.join(", ")} />
            </label>
            <p className="muted">{t.playbackHint}</p>
            {product.hasVideo && <p className="muted">{t.playbackEditHint}</p>}
          </fieldset>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="actions">
            <button className="button small primary" type="submit" disabled={busy}>
              {busy ? t.manageSaving : t.manageSave}
            </button>
            <button className="button small" type="button" onClick={close} disabled={busy}>
              {t.manageCancel}
            </button>
          </div>
        </form>
      )}
      {mode === "delete" && (
        <div className="manage-confirm" role="alert">
          <p>{t.manageDeleteConfirm}</p>
          {error && <p className="error">{error}</p>}
          <div className="actions">
            <button className="button small danger" type="button" onClick={remove} disabled={busy}>
              {busy ? t.manageDeleting : t.manageDeleteYes}
            </button>
            <button className="button small" type="button" onClick={close} disabled={busy}>
              {t.manageCancel}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

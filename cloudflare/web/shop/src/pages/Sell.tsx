import { DESCRIPTION_MAX_BYTES, normalizeDescription, utf8Bytes, type Product } from "@demo/shared";
import { useState, type FormEvent } from "react";
import {
  ApiError,
  deleteProduct,
  listProducts,
  registerProduct,
  replaceMedia,
  SELLER_LOGIN_URL,
  sellerSession,
  updateProduct,
} from "../api.ts";
import { LoadError } from "../components/Layout.tsx";
import { useLoad } from "../hooks.ts";
import { TransformedImage } from "../media.tsx";
import { errorText, t } from "../strings.ts";

const NAME_MAX_LENGTH = 80;

/**
 * 오류를 화면 문구로 바꾼다. API가 코드를 주지 않은 실패(네트워크 오류, Access의 로그인 리다이렉트)는
 * 세션을 다시 확인해 로그인 만료인지 연결 문제인지 구분한다.
 */
async function explain(e: unknown, fallback: string): Promise<string> {
  if (e instanceof ApiError) return errorText[e.message] ?? fallback;
  return (await sellerSession()).signedIn ? t.networkFailed : t.sessionExpired;
}

function ErrorNote({ text }: { text: string }) {
  return (
    <p className="error" role="alert">
      {text}{" "}
      {text === t.sessionExpired && (
        <a className="link" href={SELLER_LOGIN_URL} target="_blank" rel="noopener noreferrer">
          {t.sellLogin}
        </a>
      )}
    </p>
  );
}

/** 재생 제한 입력. 국가를 지정하면 서명 재생이 함께 켜지므로 체크박스를 켠 상태로 고정한다. */
function PlaybackFields({ signed, countries: initial, editHint }: { signed: boolean; countries: string; editHint?: boolean }) {
  const [countries, setCountries] = useState(initial);
  const [on, setOn] = useState(signed);
  const forced = countries.trim() !== "";
  return (
    <fieldset>
      <legend>{t.playbackTitle}</legend>
      <label className="check">
        <input name="signed" type="checkbox" checked={forced || on} disabled={forced} onChange={(e) => setOn(e.target.checked)} />
        {t.fieldSigned}
      </label>
      <label>
        {t.fieldCountries}
        <input
          name="countries"
          placeholder="KR, JP"
          maxLength={60}
          pattern="[\s,]*[A-Za-z]{2}([\s,]+[A-Za-z]{2})*[\s,]*"
          title={t.countriesFormat}
          value={countries}
          onChange={(e) => setCountries(e.target.value)}
        />
      </label>
      <p className="muted">{t.playbackHint}</p>
      {editHint && <p className="muted">{t.playbackEditHint}</p>}
    </fieldset>
  );
}

/** 입력한 내용이 있으면 확인을 받은 뒤에 취소한다. */
const confirmDiscard = (dirty: boolean) => !dirty || window.confirm(t.discardConfirm);

/** 파트너 관리: 등록된 솔루션 목록에서 등록, 수정, 삭제를 한다. 로그인한 파트너는 모든 솔루션을 관리할 수 있다. */
export function Sell() {
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState<string>();
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<{ product: Product; direct: boolean }>();
  const solutions = useLoad(listProducts, [version], true);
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
        {solutions.state === "error" && <LoadError />}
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
  const [busy, setBusy] = useState<"idle" | "uploading" | "registering">("idle");
  const [error, setError] = useState<string>();
  const [description, setDescription] = useState("");
  const [dirty, setDirty] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (normalizeDescription(description) === undefined) {
      setError(errorText.description_too_long);
      return;
    }
    setBusy("uploading");
    setError(undefined);
    try {
      onCreated(await registerProduct(new FormData(event.currentTarget), () => setBusy("registering")));
    } catch (e) {
      setError(await explain(e, t.submitFailed));
      setBusy("idle");
    }
  }

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)}>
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
      <PlaybackFields signed={false} countries="" />
      {error && <ErrorNote text={error} />}
      <div className="actions">
        <button className="button primary" type="submit" disabled={busy !== "idle"}>
          {busy === "uploading" ? t.submitting : busy === "registering" ? t.registering : t.submit}
        </button>
        <button className="button" type="button" onClick={() => confirmDiscard(dirty) && onCancel()} disabled={busy !== "idle"}>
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
  const [dirty, setDirty] = useState(false);

  const close = () => {
    setDirty(false);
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
        signed: form.get("signed") === "on" || String(form.get("countries") ?? "").trim() !== "",
        countries: String(form.get("countries") ?? ""),
      });
    } catch (e) {
      setError(await explain(e, t.manageSaveFailed));
      setBusy(false);
      return;
    }
    if (!image && !video) return onChanged();
    try {
      const result = await replaceMedia(product.id, image, video);
      onChanged(result.streamRemoved ? undefined : t.manageStreamLeft);
    } catch (e) {
      setError(`${t.manageMediaFailed}: ${await explain(e, t.manageSaveFailed)}`);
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
      setError(await explain(e, t.manageDeleteFailed));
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
        <form onSubmit={save} onChange={() => setDirty(true)}>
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
          <PlaybackFields signed={product.playback.signed} countries={product.playback.allowedCountries.join(", ")} editHint={product.hasVideo} />
          {error && <ErrorNote text={error} />}
          <div className="actions">
            <button className="button small primary" type="submit" disabled={busy}>
              {busy ? t.manageSaving : t.manageSave}
            </button>
            <button className="button small" type="button" onClick={() => confirmDiscard(dirty) && close()} disabled={busy}>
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

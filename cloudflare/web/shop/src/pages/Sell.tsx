import { useState, type FormEvent } from "react";
import { registerProduct, SELLER_LOGIN_URL, sellerSession } from "../api.ts";
import { useLoad } from "../hooks.ts";
import { errorText, t } from "../strings.ts";

export function Sell() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const { product } = await registerProduct(new FormData(event.currentTarget));
      window.location.hash = `/solutions/${product.id}`;
    } catch (e) {
      const code = e instanceof Error ? e.message : "";
      setError(errorText[code] ?? t.submitFailed);
      setBusy(false);
    }
  }

  const session = useLoad(sellerSession, []);
  if (session.state !== "ready") return <p className="page wrap muted">{t.loading}</p>;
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
      <form onSubmit={submit}>
        <label>
          {t.fieldName}
          <input name="name" required maxLength={80} />
        </label>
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
        {error && <p className="error">{error}</p>}
        <button className="button primary" type="submit" disabled={busy}>
          {busy ? t.submitting : t.submit}
        </button>
      </form>
    </section>
  );
}

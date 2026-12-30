import type { Config } from "./api.ts";
import { t } from "./strings.ts";

/** 불러오기 실패. Access 세션이 만료된 경우에도 새로 고침하면 다시 로그인할 수 있다. */
export function LoadError({ code, message = t.loadFailed }: { code: string; message?: string }) {
  return (
    <div className="error" role="alert">
      <p>{message}</p>
      <p>
        <button type="button" onClick={() => window.location.reload()}>
          {t.reload}
        </button>{" "}
        <span className="mono muted">{code}</span>
      </p>
    </div>
  );
}

/** 보여줄 파일이 없을 때 솔루션을 등록하는 화면으로 안내한다. */
export function Empty({ text, config }: { text: string; config: Config }) {
  return (
    <p className="muted">
      {text}{" "}
      <a className="link" href={`${config.shopOrigin}/#/sell`} target="_blank" rel="noreferrer">
        {t.goSell} ↗
      </a>
    </p>
  );
}

import { useEffect, useRef, useState } from "react";
import { categories, packages } from "../catalog.ts";
import { t } from "../strings.ts";

const links = [
  { href: "#/packages", label: t.navPackages, section: "packages" },
  { href: "#/products", label: t.navProducts, section: "products" },
  { href: "#/solutions", label: t.navSolutions, section: "solutions" },
  { href: "#/sell", label: t.navSell, section: "sell" },
];

function Brand() {
  return (
    <a className="brand" href="#/">
      <span className="brand-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {t.brand}
    </a>
  );
}

/** 데모 표시 줄은 헤더와 함께 고정되어 어느 화면, 어느 스크롤 위치에서도 보인다. 사이트 구성으로 가는 버튼도 여기에 둔다. */
export function Header({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const [still, setStill] = useState(
    () => (localStorage.getItem("motion") ?? (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "off" : "on")) === "off",
  );
  useEffect(() => {
    document.documentElement.dataset.motion = still ? "off" : "on";
  }, [still]);
  const toggleMotion = () => {
    localStorage.setItem("motion", still ? "on" : "off");
    setStill(!still);
  };
  // 모바일 메뉴는 Escape와 메뉴 바깥을 누르는 것으로도 닫힌다.
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => !header.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);
  useEffect(() => setOpen(false), [path]);
  const section = path.split("/")[1];
  return (
    <header className="site-header" ref={header}>
      <div className="demo-strip">
        <div className="wrap">
          <p role="note">
            <span className="demo-dot" aria-hidden="true" />
            {t.demoNoticeShort}
          </p>
          <div className="strip-actions">
            <button type="button" className="strip-button plain" aria-pressed={still} onClick={toggleMotion}>
              {t.motionStop}
            </button>
            <a className="strip-button" href="#/architecture" aria-current={section === "architecture" ? "page" : undefined}>
              {t.navArch}
            </a>
          </div>
        </div>
      </div>
      <div className="wrap nav-row">
        <Brand />
        <button
          type="button"
          className="menu-button"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen(!open)}
        >
          {t.menu}
        </button>
        <nav id="site-nav" className={open ? "open" : undefined}>
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={l.section === "sell" ? "nav-cta" : undefined}
              aria-current={section === l.section ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="footer-about">
          <Brand />
          <p className="footer-notice">{t.demoNotice}</p>
        </div>
        <div>
          <h2>{t.footPackages}</h2>
          <ul>
            {packages.map((p) => (
              <li key={p.id}>
                <a href={`#/packages/${p.id}`}>{p.name}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>{t.footCategories}</h2>
          <ul>
            {categories.map((c) => (
              <li key={c.id}>
                <a href={`#/products?c=${c.id}`}>{c.name}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>{t.footDemo}</h2>
          <ul>
            <li>
              <a href="#/solutions">{t.navSolutions}</a>
            </li>
            <li>
              <a href="#/architecture">{t.navArch}</a>
            </li>
            <li>
              <a href="#/sell">{t.navSell}</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="wrap footer-base">
        <span>{t.demoNoticeShort}</span>
        <span>{t.trademark}</span>
      </div>
    </footer>
  );
}

export function NotFound() {
  return (
    <section className="page wrap">
      <h1 className="h2">{t.notFound}</h1>
      <p>
        <a className="link" href="#/">
          {t.backHome}
        </a>
      </p>
    </section>
  );
}

/** 목록이나 상세를 불러오지 못했을 때. 다시 시도는 화면을 새로 불러온다. */
export function LoadError() {
  return (
    <p className="error" role="alert">
      {t.loadFailed}{" "}
      <button type="button" className="link" onClick={() => window.location.reload()}>
        {t.retry}
      </button>
    </p>
  );
}

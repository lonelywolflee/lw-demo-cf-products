import { useEffect, useState } from "react";
import { categories, packages } from "../catalog.ts";
import { t } from "../strings.ts";

const links = [
  { href: "#/packages", label: t.navPackages, section: "packages" },
  { href: "#/products", label: t.navProducts, section: "products" },
  { href: "#/solutions", label: t.navSolutions, section: "solutions" },
  { href: "#/architecture", label: t.navArch, section: "architecture" },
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

/** 데모 표시 줄은 헤더와 함께 고정되어 어느 화면, 어느 스크롤 위치에서도 보인다. */
export function Header({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const section = path.split("/")[1];
  return (
    <header className="site-header">
      <p className="demo-strip" role="note">
        <span className="demo-dot" aria-hidden="true" />
        {t.demoNoticeShort}
      </p>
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

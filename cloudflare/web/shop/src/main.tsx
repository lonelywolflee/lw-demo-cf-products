import { StrictMode, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Footer, Header, NotFound } from "./components/Layout.tsx";
import { useRoute } from "./hooks.ts";
import { Architecture } from "./pages/Architecture.tsx";
import { Landing } from "./pages/Landing.tsx";
import { PackageDetail, Packages } from "./pages/Packages.tsx";
import { ProductDetail, Products } from "./pages/Products.tsx";
import { Sell } from "./pages/Sell.tsx";
import { SolutionDetail } from "./pages/SolutionDetail.tsx";
import { Solutions } from "./pages/Solutions.tsx";
import { t } from "./strings.ts";
import "./styles.css";

const baseTitle = document.title;
const sectionTitles: Record<string, string> = {
  packages: t.navPackages,
  products: t.navProducts,
  solutions: t.navSolutions,
  architecture: t.navArch,
  sell: t.navSell,
};

function Page({ path, query }: { path: string; query: URLSearchParams }) {
  const [, section, id] = path.split("/");
  if (path === "/") return <Landing />;
  if (section === "packages") return id ? <PackageDetail id={id} /> : <Packages />;
  if (section === "products") return id ? <ProductDetail id={id} /> : <Products category={query.get("c")} />;
  if (section === "solutions") return id ? <SolutionDetail id={id} /> : <Solutions />;
  if (path === "/architecture") return <Architecture />;
  if (path === "/sell") return <Sell />;
  return <NotFound />;
}

function App() {
  const route = useRoute();
  const [path = "/", search = ""] = route.split("?");
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
  // 화면이 바뀐 것을 제목과 포커스로 알린다. 목록 필터처럼 쿼리만 바뀔 때는 포커스를 그대로 둔다.
  const first = useRef(true);
  useEffect(() => {
    // shortcut: 상세 화면도 메뉴 이름을 제목으로 쓴다. 항목 이름이 필요해지면 각 화면에서 제목을 설정한다.
    const section = sectionTitles[path.split("/")[1] ?? ""];
    document.title = section ? `${section} · ${baseTitle}` : baseTitle;
    if (!first.current) document.getElementById("main")?.focus({ preventScroll: true });
    first.current = false;
  }, [path]);
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById("main")?.focus())}>
        {t.skip}
      </a>
      <Header path={path} />
      <main id="main" tabIndex={-1}>
        <Page path={path} query={new URLSearchParams(search)} />
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

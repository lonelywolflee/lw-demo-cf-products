import { StrictMode, useEffect } from "react";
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

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { useRoute } from "./hooks.ts";
import { ProductDetail } from "./pages/ProductDetail.tsx";
import { ProductList } from "./pages/ProductList.tsx";
import { Sell } from "./pages/Sell.tsx";
import { t } from "./strings.ts";
import "./styles.css";

function App() {
  const route = useRoute();
  const detail = route.match(/^\/p\/([\w-]+)$/);
  return (
    <>
      <header>
        <a className="brand" href="#/">
          {t.brand}
        </a>
        <nav>
          <a href="#/" aria-current={route === "/" ? "page" : undefined}>
            {t.navProducts}
          </a>
          <a href="#/sell" aria-current={route === "/sell" ? "page" : undefined}>
            {t.navSell}
          </a>
        </nav>
      </header>
      <main>{detail ? <ProductDetail id={detail[1]!} /> : route === "/sell" ? <Sell /> : <ProductList />}</main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

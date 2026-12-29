import { describe, expect, it } from "vitest";
import { isAllowed } from "./probe.ts";

const allowed = ["https://cf-demo-shop.lonelywolf.pro", ""];
const check = (url: string) => isAllowed(new URL(url), allowed);

describe("isAllowed", () => {
  it("allows any path on a listed origin", () => {
    expect(check("https://cf-demo-shop.lonelywolf.pro/cdn-cgi/image/width=100/a.jpg")).toBe(true);
  });
  it("rejects other hosts, schemes, ports, and look-alikes", () => {
    expect(check("https://example.com/")).toBe(false);
    expect(check("http://cf-demo-shop.lonelywolf.pro/")).toBe(false);
    expect(check("https://cf-demo-shop.lonelywolf.pro:8443/")).toBe(false);
    expect(check("https://cf-demo-shop.lonelywolf.pro.example.com/")).toBe(false);
    expect(check("https://cf-demo-shop.lonelywolf.pro@example.com/")).toBe(false);
  });
});

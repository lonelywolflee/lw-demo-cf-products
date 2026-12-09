import { useEffect, useState } from "react";

/** 해시 기반 경로. "#/p/123" → "/p/123" */
export function useRoute(): string {
  const read = () => window.location.hash.slice(1) || "/";
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export type Loadable<T> = { state: "loading" } | { state: "error"; code: string } | { state: "ready"; data: T };

export function useLoad<T>(load: () => Promise<T>, deps: unknown[]): Loadable<T> {
  const [value, setValue] = useState<Loadable<T>>({ state: "loading" });
  useEffect(() => {
    let cancelled = false;
    setValue({ state: "loading" });
    load().then(
      (data) => !cancelled && setValue({ state: "ready", data }),
      (error: unknown) => !cancelled && setValue({ state: "error", code: error instanceof Error ? error.message : "unknown" }),
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}

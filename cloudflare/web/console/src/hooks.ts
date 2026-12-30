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

/** keep이 참이면 다시 불러오는 동안 이전 데이터를 그대로 보여준다. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[], keep = false): Loadable<T> {
  const [value, setValue] = useState<Loadable<T>>({ state: "loading" });
  useEffect(() => {
    let cancelled = false;
    setValue((v) => (keep && v.state === "ready" ? v : { state: "loading" }));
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

/** 다른 기능에 다녀와도 패널 설정이 유지되도록 sessionStorage에 저장한다. */
export function useStored<T>(key: string, initial: T): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    const saved = sessionStorage.getItem(key);
    return saved === null ? initial : (JSON.parse(saved) as T);
  });
  return [
    value,
    (next) => {
      sessionStorage.setItem(key, JSON.stringify(next));
      setValue(next);
    },
  ];
}

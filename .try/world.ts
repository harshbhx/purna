// A place and a moment for a page to be read in: for scripts in node, where there's no browser.
const g = globalThis as any, Real = Date, store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; }, clear: () => m.clear() }; };
export function browser() {
  g.window = g; g.addEventListener = () => {}; g.removeEventListener = () => {}; g.scrollTo = () => {}; g.innerHeight = 800; g.innerWidth = 1200;
  g.localStorage = store(); g.sessionStorage = store();
  g.document = { body: {}, createElement: () => ({ getContext: () => null, style: {} }), getElementById: () => null, querySelector: () => null, documentElement: { classList: { contains: () => false } }, addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };
  g.location = { host: "purna.byharsh.cv", hash: "", pathname: "/doctor", search: "", origin: "https://purna.byharsh.cv", href: "https://purna.byharsh.cv/doctor" };
  g.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
}
export function at<T>(tz: string, now: number, run: () => T): T {
  process.env.TZ = tz;
  class Then extends Real { constructor(...a: any[]) { if (a.length) super(...(a as [any])); else super(now); } static now() { return now; } }
  g.Date = Then;
  try { return run(); } finally { g.Date = Real; }
}

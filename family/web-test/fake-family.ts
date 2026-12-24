// A family's page against a made-up server: what it asked for is kept, and any answer can be swapped.
import { act, configure, fireEvent, screen } from "@testing-library/react";
import { vi } from "vitest";
// The page and the example load on demand; fetched here once, so the first test doesn't wait for them.
import "@/lib/example";
import "@/pages/FamilyApp";
import { toCard } from "@/lib/session";
import type { Me, SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";

// A busy machine is slow, not wrong.
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 30_000 });

export const demo = demoJson as unknown as SessionJson[];
export const KEY = "K".repeat(43), TOKEN = "T".repeat(43);
export type Call = { method: string; path: string; auth: string | null; body: any };
export const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
export const refusal = (message: string, status = 400, code = "x") => json({ error: { code, message } }, status);

/** The demo rounds, moved so the newest was `ago` days ago; the newest first. */
export function roundsUntil(ago: number, n = demo.length): SessionJson[] {
  const oldest = demo.slice().sort((a, b) => a.startedAt.localeCompare(b.startedAt)).slice(0, n), newest = Date.parse(oldest[oldest.length - 1].startedAt);
  const last = new Date();
  last.setDate(last.getDate() - ago);
  last.setHours(0, 5, 0, 0);
  return oldest.map((s) => { const at = new Date(last); at.setDate(at.getDate() - Math.round((newest - Date.parse(s.startedAt)) / 86400000)); return { ...s, startedAt: at.toISOString() }; }).reverse();
}
/** The middle of today. Just after midnight the example's last round is yesterday's, and `roundsUntil(0)` is still to come. */
export const noon = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
export const meOf = (rounds: SessionJson[], over: Partial<Me> = {}): Me => ({ patient: { name: "Nani", createdAt: rounds[rounds.length - 1]?.startedAt }, sessions: rounds.map(toCard), notes: [], shares: [], plan: null, noticed: [], ...over });

export function fakeServer(me: () => Me, rounds: SessionJson[] = [], over: Partial<Record<string, (c: Call) => Response | Promise<Response>>> = {}): Call[] {
  const calls: Call[] = [];
  const routes: Record<string, (c: Call) => Response | Promise<Response>> = {
    "GET /me": () => json(me()),
    "GET /me/all": () => json(me()),
    "PUT /me/noticed": (c) => json(c.body),
    "POST /me/shares": () => json({ id: "sh_1", token: TOKEN, expiresAt: new Date(Date.now() + 7 * 86400000).toISOString() }, 201),
    "DELETE /me/shares/sh_1": () => new Response(null, { status: 204 }),
    "PATCH /me/shares/sh_1": (c) => json({ id: "sh_1", expiresAt: new Date(Date.now() + c.body.days * 86400000).toISOString() }),
    "POST /me/import": () => json({ sessionId: "s1" }, 201),
    "DELETE /me": (c) => (c.body.confirm === "Nani" ? new Response(null, { status: 204 }) : refusal("Type the name exactly as shown.")),
    ...over,
  };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const method = (init.method ?? "GET").toUpperCase(), path = new URL(url, "https://purna.byharsh.cv").pathname.replace("/api/v1", "");
    const c: Call = { method, path, auth: new Headers(init.headers).get("authorization"), body: init.body ? JSON.parse(String(init.body)) : null };
    calls.push(c);
    const one = /^\/me\/sessions\/(.+)$/.exec(path), round = one && rounds.find((s) => s.sessionId === one[1]);
    const h = routes[`${method} ${path}`];
    return h ? h(c) : round ? json({ session: round }) : refusal("Not found", 404, "not_found");
  });
  return calls;
}
export const opened = (name = "Nani") => screen.findByRole("heading", { level: 1, name: `${name}’s practice` });
/** Waits for the address to change, however busy the machine is, and for the page to follow. */
const moved = (go: () => void) => act(async () => {
  await new Promise<void>((ok) => { const id = setTimeout(ok, 3000); window.addEventListener("hashchange", () => { clearTimeout(id); setTimeout(ok, 0); }, { once: true }); go(); });
});
/** Presses a link or a button the way a person does: it has the focus, and a link to somewhere else on the page is followed. */
export async function press(el: HTMLElement): Promise<void> {
  const to = el.getAttribute("href");
  el.focus();
  if (to?.startsWith("#") && to !== (location.hash || "#today")) await moved(() => fireEvent.click(el));
  else await act(async () => { fireEvent.click(el); await new Promise((ok) => setTimeout(ok, 0)); });
}
/** The browser's Back button. */
export const back = () => moved(() => history.back());
/** A tab, along the bottom or in the top bar. */
export const tabLink = (name: string) => screen.getAllByRole("link", { name: new RegExp(`^${name}`) }).find((a) => a.closest("nav"))!;

// /family: the family's own page. With a key it's their dashboard; #example opens the same dashboard with example data;
// otherwise it asks for the code from the headset or glasses.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { CodeForm } from "@/components/site/code-form";
import { SiteFrame, useSite } from "@/components/site/site";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ApiError, api, clearKey, getKey, setKey, takeFragment } from "@/lib/api";
import { STRINGS } from "@/lib/i18n";
import { toCard } from "@/lib/session";
import type { Me, SessionJson } from "@/lib/types";
// The dashboard loads after pairing or for the example, not with the form.
const Dashboard = lazy(() => import("@/pages/Dashboard").then((m) => ({ default: m.Dashboard })));

type View = { kind: "code" } | { kind: "loading" } | { kind: "dash"; me: Me; demo: boolean };

/** The example family: simulated players' rounds, newest first. */
async function example(): Promise<{ me: Me; sessions: SessionJson[] }> {
  const sessions = (await import("../../public/demo/sessions.json")).default as unknown as SessionJson[];
  const sorted = sessions.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return {
    sessions: sorted,
    me: {
      patient: { name: "Papa" },
      sessions: sorted.map(toCard),
      notes: [{ id: "demo", text: "Good progress on the left side. Keep the hint delay at 6 s and try Hard on Friday.", createdAt: sorted[1]?.startedAt ?? new Date().toISOString() }],
      shares: [],
    },
  };
}

export function Family() {
  const { t, lang } = useSite();
  const words = useRef(STRINGS[lang]);
  words.current = STRINGS[lang];
  const [key, setFamilyKey] = useState<string | null>(() => {
    const k = takeFragment("k");
    if (k) setKey(k);
    return getKey();
  });
  const [view, setView] = useState<View>(() => (location.hash === "#example" || key ? { kind: "loading" } : { kind: "code" }));
  const [flash, setFlash] = useState<{ kind: "success" | "danger"; text: string } | null>(null);
  const sessions = useRef(new Map<string, SessionJson>());

  const load = useCallback(async (k: string) => {
    try {
      const me = await api<Me>("/me", { auth: k });
      setView({ kind: "dash", me, demo: false });
    } catch (e) {
      const gone = e instanceof ApiError && e.status === 401;
      if (gone) { clearKey(); setFamilyKey(null); }
      setView({ kind: "code" });
      setFlash({ kind: "danger", text: gone ? words.current.keyGone : (e as Error).message });
    }
  }, []);

  const openExample = useCallback(async () => {
    const ex = await example();
    for (const s of ex.sessions) sessions.current.set(s.sessionId, s);
    setView({ kind: "dash", demo: true, me: ex.me });
  }, []);

  useEffect(() => {
    const show = () => { if (location.hash === "#example") void openExample(); };
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, [openExample]);
  useEffect(() => { if (key && location.hash !== "#example") void load(key); }, [key, load]);

  const toCode = (text: string | null) => {
    clearKey();
    setFamilyKey(null);
    sessions.current.clear();
    history.replaceState(null, "", "/family");
    setView({ kind: "code" });
    setFlash(text ? { kind: "success", text } : null);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const leaveExample = () => {
    sessions.current.clear();
    history.replaceState(null, "", "/family");
    if (key) { setView({ kind: "loading" }); void load(key); } else setView({ kind: "code" });
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const loading = <p className="p-8 text-muted-foreground">{t.code.opening}</p>;
  if (view.kind === "loading") return loading;
  if (view.kind === "dash") {
    return (
      <Suspense fallback={loading}>
        <Dashboard
          me={view.me}
          demo={view.demo}
          familyKey={key}
          sessionsById={sessions.current}
          onReload={() => (key ? load(key) : Promise.resolve())}
          onSignOut={() => toCode(words.current.signedOut)}
          onDeleted={() => toCode(words.current.deleted)}
          onLeaveExample={leaveExample}
        />
      </Suspense>
    );
  }
  return (
    <SiteFrame plain>
      {flash && <div id="flash" className="wrap pt-6"><Alert variant={flash.kind}>{flash.text}</Alert></div>}
      <div className="wrap grid gap-x-16 gap-y-12 pt-14 pb-24 md:pt-20 md:pb-32 lg:grid-cols-[1.1fr_1fr]">
        <section aria-labelledby="page-h">
          <h1 id="page-h" className="display m-0 max-w-[14ch] text-[clamp(40px,5.6vw,68px)] leading-[1.03] text-balance">{t.code.h}</h1>
          <p className="m-0 mt-6 max-w-[46ch] text-[19px] leading-[1.55] text-muted-foreground md:text-[21px]">{t.code.lede}</p>
          <Button variant="outline" size="lg" className="mt-8" onClick={() => { location.hash = "example"; }}>{t.code.example}</Button>
        </section>
        <CodeForm onPaired={(k) => { setKey(k); setFlash(null); setView({ kind: "loading" }); setFamilyKey(k); }} />
      </div>
    </SiteFrame>
  );
}

import { ChevronDown, Copy, FileUp, LogOut, Play, Share2, Trash2, UserPlus } from "lucide-react";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AppHeader } from "@/components/purna/app-header";
import { EarlierRound, LatestRound } from "@/components/purna/session-card";
import { SearchOnTable } from "@/components/purna/table/search-on-table";
import { TrendChart } from "@/components/purna/trend-chart";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, parseImport } from "@/lib/api";
import { daysSince, fmtDate, fmtWhen } from "@/lib/format";
import { dayToDay, measures, patientSide, therapistRows } from "@/lib/session";
import type { Me, SessionJson, Share } from "@/lib/types";
import { SkipLink } from "@/components/purna/skip-link";
import { SiteFooter } from "@/components/site/footer";
import { useSite } from "@/components/site/site";
import { foundWords, LangContext, measuresIn, presetName, STRINGS, locale } from "@/lib/i18n";
import { startHref } from "@/lib/start";

type Msg = { kind: "success" | "danger" | "warn"; text: string } | null;
type Panel = null | "share" | "invite" | "import" | "delete";
/** Earlier rounds shown before "Show all". */
const FEW = 5;

async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

function CopyButton({ text, label, done: doneText, prompt }: { text: string; label: string; done: string; prompt: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button type="button" variant="outline" onClick={async () => { if (await copyText(text)) { setDone(true); setTimeout(() => setDone(false), 1600); } else window.prompt(prompt, text); }}>
      <Copy />{done ? doneText : label}
    </Button>
  );
}

export function Dashboard(props: {
  me: Me;
  demo: boolean;
  familyKey: string | null;
  sessionsById: Map<string, SessionJson>;
  onReload: () => Promise<void>;
  onSignOut: () => void;
  onDeleted: () => void;
  onLeaveExample: () => void;
}) {
  const { lang, t: site } = useSite();
  const t = STRINGS[lang];
  const { me, demo, familyKey, sessionsById } = props;
  const [open, setOpen] = useState<SessionJson | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [replayKey, setReplayKey] = useState(0);
  const [every, setEvery] = useState(false);
  const [shares, setShares] = useState<Share[]>(me.shares);
  const [newLink, setNewLink] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [importText, setImportText] = useState("");
  const [confirm, setConfirm] = useState("");
  const opener = useRef<HTMLElement | null>(null);
  const remember = () => { opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; };
  const refocus = (e: Event) => { e.preventDefault(); opener.current?.focus(); };
  useEffect(() => setShares(me.shares), [me.shares]);
  useLayoutEffect(() => {
    // Open at the top, also after the browser settles focus and layout from the page we came from.
    const top = () => window.scrollTo({ top: 0, behavior: "instant" });
    top();
    const raf = requestAnimationFrame(top);
    return () => cancelAnimationFrame(raf);
  }, []);

  const newest = me.sessions[0];
  const earlier = me.sessions.slice(1);
  const points = useMemo(() => me.sessions.slice().reverse().map((c) => ({ date: c.startedAt, left: c.leftPct, right: c.rightPct })), [me.sessions]);
  const side = patientSide(me.sessions);
  const band = useMemo(() => dayToDay(points.map((p) => (side === "R" ? p.right : p.left))), [points, side]);
  const name = me.patient.name;

  async function openSession(id: string) {
    remember();
    let s = sessionsById.get(id);
    if (!s && familyKey) {
      try {
        s = (await api<{ session: SessionJson }>(`/me/sessions/${id}`, { auth: familyKey })).session;
        sessionsById.set(id, s);
      } catch (e) { setMsg({ kind: "danger", text: (e as Error).message }); return; }
    }
    if (s) { setReplayKey(0); setOpen(s); }
  }

  function closePanel(p: Panel) { remember(); setPanel(p); setMsg(null); setNewLink(null); }

  async function makeShare() {
    try {
      const r = await api<{ id: string; token: string; expiresAt: string }>("/me/shares", { method: "POST", body: { days: 7 }, auth: familyKey });
      setNewLink(`${location.origin}/doctor#t=${r.token}`);
      setShares((s) => [{ id: r.id, expiresAt: r.expiresAt, createdAt: new Date().toISOString() }, ...s]);
      setMsg(null);
    } catch (e) { setMsg({ kind: "danger", text: (e as Error).message }); }
  }
  async function stopShare(id: string) {
    try {
      await api(`/me/shares/${id}`, { method: "DELETE", auth: familyKey });
      setShares((s) => s.filter((x) => x.id !== id));
      setNewLink(null);
      setMsg({ kind: "success", text: t.stopped });
    } catch (e) { setMsg({ kind: "danger", text: (e as Error).message }); }
  }
  async function doImport(e: FormEvent) {
    e.preventDefault();
    const session = parseImport(importText);
    if (!session) return setMsg({ kind: "danger", text: t.notASession });
    try {
      const r = await api<{ duplicate?: boolean }>("/me/import", { method: "POST", body: { session }, auth: familyKey });
      setImportText("");
      setMsg({ kind: "success", text: r.duplicate ? t.alreadyHere : t.imported });
      await props.onReload();
    } catch (x) { setMsg({ kind: "danger", text: (x as Error).message }); }
  }
  async function doDelete(e: FormEvent) {
    e.preventDefault();
    try {
      await api("/me", { method: "DELETE", body: { confirm }, auth: familyKey });
      props.onDeleted();
    } catch (x) { setMsg({ kind: "danger", text: (x as Error).message }); }
  }

  // A weekday says "this week"; anything older needs its date.
  const days = newest ? daysSince(newest.startedAt) : 0;
  const nudge = !newest || demo || days <= 3 ? null : t.since(fmtDate(newest.startedAt, days < 7 ? { weekday: "long" } : { day: "numeric", month: "long" }, lang), days >= 7);

  return (
    <LangContext.Provider value={lang}>
    <div id="dash" lang={lang} className="flex min-h-dvh flex-col bg-surface">
      <SkipLink />
      <AppHeader>
        {!demo && <Button variant="ghost" size="sm" onClick={props.onSignOut}><LogOut />{t.signOut}</Button>}
        {demo && <Button variant="outline" size="sm" onClick={props.onLeaveExample}>{site.nav.code}</Button>}
      </AppHeader>

      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-7 px-5 py-8 outline-none md:px-10 md:py-12">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
          <div>
            <p className="m-0 text-[16px] text-muted-foreground">{demo ? <Badge id="demo-badge" variant="warn">{t.example}</Badge> : new Date().toLocaleDateString(locale(lang), { weekday: "long", day: "numeric", month: "long" })}</p>
            <h1 className="display m-0 mt-1 text-[clamp(34px,4.4vw,52px)] leading-[1.08]">{t.practiceOf(name)}</h1>
          </div>
          <div id="tools" className="no-print flex flex-wrap gap-2.5">
            <Button size="lg" asChild><a id="start-round" href={startHref()} className="no-underline">{t.start}</a></Button>
            {!demo && <Button size="lg" variant="outline" onClick={() => closePanel("share")}><Share2 />{t.shareDoctor}</Button>}
            {!demo && <Button size="lg" variant="outline" onClick={() => closePanel("invite")}><UserPlus />{t.inviteFamily}</Button>}
          </div>
        </div>

        {demo && <p id="demo-note" className="m-0 -mt-2 max-w-[62ch] text-[17px] text-muted-foreground">{t.demoAlert}</p>}
        {me.plan && <Alert id="plan-note" variant="success">{t.planSet(presetName(me.plan.preset, lang), me.plan.hintDelayS, fmtDate(me.plan.setAt, { day: "numeric", month: "long" }, lang))}</Alert>}
        {nudge && <Alert variant="warn" className="nudge">{nudge}</Alert>}
        {msg && panel === null && <Alert variant={msg.kind}>{msg.text}</Alert>}

        <div className="grid items-start gap-x-8 gap-y-7 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-7">
            <section id="latest" aria-labelledby="latest-h" className="flex flex-col gap-3">
              <h2 id="latest-h" className="m-0 text-[21px]">{t.latest}</h2>
              {newest ? <LatestRound c={newest} onOpen={() => openSession(newest.id)} /> : <Card><CardContent className="pt-6 text-[17px] text-muted-foreground">{t.noPractice}</CardContent></Card>}
            </section>
            {newest && (
              <Card>
                <CardHeader><CardTitle className="text-[21px]">{t.overTime}</CardTitle><CardDescription className="text-[16px]">{t.overTimeHelp}</CardDescription></CardHeader>
                <CardContent id="trend" className="pt-3">
                  <TrendChart points={points} band={band} bandSide={side} />
                  {band && <p id="band-note" className="m-0 mt-2 text-[15px] text-muted-foreground">{t.band(me.patient.name)}</p>}
                </CardContent>
              </Card>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-7">
            <Card>
              <CardHeader><CardTitle className="text-[21px]">{t.notesTitle}</CardTitle></CardHeader>
              <CardContent id="notes" className="flex flex-col gap-3 pt-3">
                {me.notes.length ? me.notes.map((n) => (
                  <div key={n.id} className="note rounded-xl bg-warn-bg p-4 text-[17px] leading-normal whitespace-pre-wrap text-warn">
                    <span className="mb-1 block text-[15px]">{fmtDate(n.createdAt, { day: "numeric", month: "long", year: "numeric" }, lang)}</span>{n.text}
                  </div>
                )) : <p className="m-0 text-[16px] text-muted-foreground">{t.notesEmpty}</p>}
              </CardContent>
            </Card>
            {earlier.length > 0 && (
              <Card>
                <CardHeader><CardTitle id="earlier-h" className="text-[21px]">{t.earlier}</CardTitle></CardHeader>
                <CardContent className="pt-1.5">
                  <div id="earlier" role="group" aria-labelledby="earlier-h" className="flex flex-col">
                    {(every ? earlier : earlier.slice(0, FEW)).map((c) => <EarlierRound key={c.id} c={c} onOpen={() => openSession(c.id)} />)}
                  </div>
                  {!every && earlier.length > FEW && <Button id="show-all" variant="outline" className="mt-3" onClick={() => setEvery(true)}>{t.showAll(earlier.length)}</Button>}
                </CardContent>
              </Card>
            )}
            {!demo && (
              <Card className="no-print">
                <CardHeader><CardTitle className="text-[21px]">{t.manage}</CardTitle></CardHeader>
                <CardContent className="flex flex-wrap gap-2 pt-3">
                  <Button variant="outline" onClick={() => closePanel("import")}><FileUp />{t.importLogger}</Button>
                  <Button variant="destructive-outline" onClick={() => closePanel("delete")}><Trash2 />{t.deleteAll}</Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
      <SiteFooter plain />

      {/* Session detail */}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        {open && (
          <DialogContent wide aria-describedby="detail-summary" onCloseAutoFocus={refocus}>
            <DialogHeader>
              <DialogTitle id="detail-title" className="text-[17px] font-normal text-muted-foreground">{fmtWhen(open.startedAt, lang)}</DialogTitle>
              <DialogDescription id="detail-summary" className="text-[clamp(21px,2.4vw,27px)] leading-tight font-semibold text-balance text-foreground">
                {foundWords(open.near, lang)}
              </DialogDescription>
            </DialogHeader>
            <div>
              <div id="detail-replay"><SearchOnTable key={open.sessionId} session={open} playKey={replayKey} /></div>
              <div className="mt-3 flex items-center justify-between gap-4">
                <span className="text-[15px] text-muted-foreground">{t.replayLegend}</span>
                <Button variant="outline" className="shrink-0" onClick={() => setReplayKey((k) => k + 1)}><Play />{t.replay}</Button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(lang !== "en" ? measuresIn(open, lang) : measures(open)).map((m) => (
                <div key={m.label} className="measure rounded-xl border border-border p-3">
                  <p className="m-0 text-[14px] text-muted-foreground">{m.label}</p>
                  <p className="m-0 mt-0.5 text-[16px] leading-snug font-semibold">{m.value}</p>
                </div>
              ))}
            </div>
            <Collapsible>
              <CollapsibleTrigger className="group flex h-11 w-full items-center justify-between rounded-xl border border-border px-3.5 text-[15px] font-medium hover:bg-muted">
                {t.detailsTherapist}<ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <dl className="m-0 mt-3 grid grid-cols-[max-content_1fr] gap-x-5 gap-y-1.5 text-sm">
                  {therapistRows(open).map(([k, v]) => <Fragment key={k}><dt className="text-muted-foreground">{k}</dt><dd className="m-0 tabular-nums">{v}</dd></Fragment>)}
                </dl>
              </CollapsibleContent>
            </Collapsible>
            <p className="m-0 text-[15px] text-muted-foreground">{t.notDiagnosis}</p>
          </DialogContent>
        )}
      </Dialog>

      {/* Share with doctor */}
      <Dialog open={panel === "share"} onOpenChange={(o) => !o && setPanel(null)}>
        <DialogContent onCloseAutoFocus={refocus}>
          <DialogHeader>
            <DialogTitle>{t.shareTitle}</DialogTitle>
            <DialogDescription>{t.shareHelp}</DialogDescription>
          </DialogHeader>
          {newLink ? (
            <div id="share-new" className="flex flex-col gap-2">
              <p className="m-0 text-sm text-muted-foreground">{t.shareOnce}</p>
              <div className="linkbox rounded-xl border border-dashed border-input bg-surface px-3 py-2.5 font-mono text-[13px] break-all">{newLink}</div>
              <div><CopyButton text={newLink} label={t.copyLink} done={t.copied} prompt={t.copyThis} /></div>
            </div>
          ) : (
            <Button onClick={makeShare}>{t.makeLink}</Button>
          )}
          {shares.length > 0 && (
            <div id="share-list" className="flex flex-col">
              <p className="m-0 mb-1 text-[13px] font-medium text-muted-foreground">{t.activeLinks}</p>
              {shares.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 border-t border-border py-2.5 text-sm">
                  <span>{t.madeUntil(fmtDate(s.createdAt, undefined, lang), fmtDate(s.expiresAt, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }, lang))}</span>
                  <Button variant="ghost" size="sm" onClick={() => stopShare(s.id)}>{t.stopSharing}</Button>
                </div>
              ))}
            </div>
          )}
          {msg && <div id="share-msg"><Alert variant={msg.kind}>{msg.text}</Alert></div>}
        </DialogContent>
      </Dialog>

      {/* Invite */}
      <Dialog open={panel === "invite"} onOpenChange={(o) => !o && setPanel(null)}>
        <DialogContent onCloseAutoFocus={refocus}>
          <DialogHeader>
            <DialogTitle>{t.inviteTitle}</DialogTitle>
            <DialogDescription>{t.inviteHelp}</DialogDescription>
          </DialogHeader>
          <div id="invite-link" className="rounded-xl border border-dashed border-input bg-surface px-3 py-2.5 font-mono text-[13px] break-all">{`${location.origin}/join#k=${familyKey ?? ""}`}</div>
          <DialogFooter><CopyButton text={`${location.origin}/join#k=${familyKey ?? ""}`} label={t.copyInvite} done={t.copied} prompt={t.copyThis} /></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import */}
      <Dialog open={panel === "import"} onOpenChange={(o) => !o && setPanel(null)}>
        <DialogContent onCloseAutoFocus={refocus}>
          <form onSubmit={doImport} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>{t.importTitle}</DialogTitle>
              <DialogDescription>{t.importHelp}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2"><Label htmlFor="import-text">{t.sessionLine}</Label><Textarea id="import-text" value={importText} onChange={(e) => setImportText(e.target.value)} spellCheck={false} className="font-mono text-[12px]" /></div>
            <div id="import-msg" className="empty:hidden">{msg && <Alert variant={msg.kind}>{msg.text}</Alert>}</div>
            <DialogFooter><Button type="submit">{t.importBtn}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete */}
      <Dialog open={panel === "delete"} onOpenChange={(o) => !o && setPanel(null)}>
        <DialogContent onCloseAutoFocus={refocus}>
          <form id="delete-panel" onSubmit={doDelete} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>{t.deleteTitle}</DialogTitle>
              <DialogDescription>{t.deleteHelp}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2"><Label htmlFor="delete-confirm">{t.typeToConfirm(name)}</Label><Input id="delete-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" /></div>
            {msg && <Alert variant={msg.kind}>{msg.text}</Alert>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPanel(null)}>{t.cancel}</Button>
              <Button type="submit" variant="destructive">{t.deleteAll}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
    </LangContext.Provider>
  );
}

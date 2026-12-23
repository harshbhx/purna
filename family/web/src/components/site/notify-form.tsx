// "Tell me when it's ready": pick a headset, leave an email, get one message when Purna works on it. The server keeps the
// address, the device and the language, and nothing else (src/api.ts, migrations/0007_notify.sql).
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/api";
import { DEVICE_IDS } from "@/lib/site-text";
import { useSite } from "./site";

type DeviceId = (typeof DEVICE_IDS)[number];

export function NotifyForm() {
  const { t, lang } = useSite();
  const n = t.notify, name = (d: DeviceId) => t.devices.list[d].name;
  const [device, setDevice] = useState<DeviceId>(DEVICE_IDS[0]);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"badEmail" | "failed" | null>(null);
  const [state, setState] = useState<"form" | "done" | "undone">("form");
  const said = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (state !== "form") said.current?.focus(); }, [state]);

  async function send(method: "POST" | "DELETE") {
    setBusy(true);
    setProblem(null);
    try {
      await api("/notify", { method, body: { email, device, lang } });
      setState(method === "POST" ? "done" : "undone");
    } catch (x) {
      setProblem(x instanceof ApiError && x.code === "bad_email" ? "badEmail" : "failed");
    } finally {
      setBusy(false);
    }
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setProblem("badEmail");
    void send("POST");
  };

  if (state !== "form") {
    return (
      <div className="flex flex-col items-start gap-5">
        <div>
          <p ref={said} tabIndex={-1} role="status" className="m-0 max-w-[40ch] text-[21px] leading-snug font-semibold outline-none">{state === "done" ? n.done(name(device)) : n.undone}</p>
          {state === "done" && <p className="m-0 mt-2 text-[17px] break-all text-muted-foreground">{email.trim()}</p>}
        </div>
        {problem && <Alert variant="danger">{n[problem]}</Alert>}
        <div className="flex flex-wrap gap-3">
          <Button type="button" size="lg" variant="outline" onClick={() => setState("form")}>{n.again}</Button>
          {state === "done" && <Button type="button" size="lg" variant="ghost" disabled={busy} onClick={() => void send("DELETE")}>{n.undo}</Button>}
        </div>
      </div>
    );
  }
  return (
    <form id="notify" noValidate onSubmit={submit} className="flex flex-col gap-6">
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2.5 p-0 text-[18px] font-semibold">{n.device}</legend>
        <div className="grid gap-2.5 grid-cols-[repeat(auto-fit,minmax(min(100%,238px),1fr))]">
          {DEVICE_IDS.map((d) => (
            <label key={d} className="flex min-h-[76px] cursor-pointer items-center gap-3 rounded-2xl border-2 border-transparent bg-card px-4 py-3 text-[18px] leading-tight text-foreground has-checked:border-primary has-checked:font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
              <input type="radio" name="device" value={d} checked={device === d} onChange={() => setDevice(d)} className="size-5 shrink-0 accent-[var(--primary)] outline-none" />
              <span>{name(d)}<span className="mt-0.5 block text-[16px] font-normal text-muted-foreground">{t.devices.list[d].short}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-2.5">
        <Label htmlFor="notify-email">{n.email}</Label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input id="notify-email" type="email" name="email" inputMode="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)}
            aria-invalid={problem === "badEmail" || undefined} aria-describedby="notify-note" className="h-[62px] border-transparent" />
          <Button type="submit" size="xl" disabled={busy} className="shrink-0">{busy ? n.sending : n.send}</Button>
        </div>
        {problem && <Alert variant="danger">{n[problem]}</Alert>}
        <p id="notify-note" className="m-0 text-[16px] text-muted-foreground">{n.privacy} <a href="/docs/privacy">{n.privacyLink}</a></p>
      </div>
    </form>
  );
}

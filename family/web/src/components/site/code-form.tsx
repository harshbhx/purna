// The code from a headset or glasses, typed in once: it opens the family's own page. It's used up the moment it arrives, so if the
// answer gets lost, pressing again asks with the same key (lib/making.ts).
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { codeOpened, keyFor } from "@/lib/making";
import { H3 } from "./parts";
import { useSite } from "./site";

export function CodeForm({ onPaired }: { onPaired: (key: string) => void }) {
  const { t } = useSite();
  const c = t.code;
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function pair(e: FormEvent) {
    e.preventDefault();
    if (!code.trim()) return setErr(c.errCode);
    if (!name.trim()) return setErr(c.errName);
    setBusy(true);
    try {
      const r = await api<{ familyKey: string }>("/pair", { method: "POST", body: { code, name, key: keyFor(code) } });
      setErr("");
      onPaired(r.familyKey);
      codeOpened(code);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form id="pair" noValidate onSubmit={pair} aria-labelledby="pair-h" className="flex flex-col gap-5">
      <div>
        <H3 id="pair-h">{c.codeH}</H3>
        <p id="pair-code-ex" className="m-0 mt-2.5 text-[18px] leading-normal text-muted-foreground">{c.codeB}</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="pair-code">{c.code}</Label>
        <Input id="pair-code" name="code" value={code} onChange={(e) => setCode(e.target.value)} aria-describedby="pair-code-ex" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} className="h-[62px] text-[22px] tracking-[0.08em] uppercase" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="pair-name">{c.name}</Label>
        <p id="pair-name-ex" className="m-0 text-[17px] text-muted-foreground">{c.nameEx}</p>
        <Input id="pair-name" name="name" value={name} onChange={(e) => setName(e.target.value)} aria-describedby="pair-name-ex" autoComplete="off" maxLength={40} className="h-[62px]" />
      </div>
      <div id="pair-msg" className="empty:hidden">{err && <Alert variant="danger">{err}</Alert>}</div>
      <Button type="submit" size="xl" disabled={busy} className="w-full">{busy ? c.opening : c.open}</Button>
    </form>
  );
}

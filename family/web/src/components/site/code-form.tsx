// The code from a headset or glasses, typed in once: it opens the family's own page.
import { useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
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
      const r = await api<{ familyKey: string }>("/pair", { method: "POST", body: { code, name } });
      setErr("");
      onPaired(r.familyKey);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form id="pair" noValidate onSubmit={pair} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="pair-code" className="text-[17px]">{c.code}</Label>
        <Input id="pair-code" name="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="DIYA-7K3P" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={12} className="h-14 text-[21px] tracking-[0.08em] uppercase" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="pair-name" className="text-[17px]">{c.name}</Label>
        <Input id="pair-name" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={c.namePh} autoComplete="off" maxLength={40} className="h-14 text-[19px]" />
      </div>
      <div id="pair-msg" className="empty:hidden">{err && <Alert variant="danger">{err}</Alert>}</div>
      <Button type="submit" size="xl" disabled={busy} className="w-full">{busy ? c.opening : c.open}</Button>
    </form>
  );
}

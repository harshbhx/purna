// A clinic writes to us about a pilot. The form only fills in an email in their own mail app; nothing is sent from this page
// and nothing is stored, and it says so.
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CONTACT } from "@/lib/facts";

const FIELDS = [
  { id: "name", label: "Your name", auto: "name" }, { id: "role", label: "What you do", auto: "organization-title", ph: "Occupational therapist" },
  { id: "place", label: "Clinic or hospital", auto: "organization" }, { id: "city", label: "City and country", auto: "off" },
] as const;

/** The email the form writes. Empty answers are left out. */
export function pilotMail(v: Record<string, string>): string {
  const lines = [...FIELDS.map((f) => (v[f.id]?.trim() ? `${f.label}: ${v[f.id].trim()}` : "")), v.about?.trim() ? `\n${v.about.trim()}` : ""].filter(Boolean);
  return `mailto:${CONTACT}?subject=${encodeURIComponent(`A pilot of Purna${v.place?.trim() ? ` at ${v.place.trim()}` : ""}`)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

export function PilotForm() {
  const [v, setV] = useState<Record<string, string>>({});
  const [opened, setOpened] = useState(false);
  const send = (e: FormEvent) => { e.preventDefault(); location.href = pilotMail(v); setOpened(true); };
  return (
    <form id="pilot-form" onSubmit={send} className="flex flex-col gap-5 rounded-3xl bg-card p-6 text-foreground md:rounded-[36px] md:p-9">
      <div className="grid gap-5 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.id} className="flex flex-col gap-2">
            <Label htmlFor={`pilot-${f.id}`}>{f.label}</Label>
            <Input id={`pilot-${f.id}`} autoComplete={f.auto} maxLength={120} placeholder={"ph" in f ? f.ph : undefined} value={v[f.id] ?? ""} onChange={(e) => setV({ ...v, [f.id]: e.target.value })} />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="pilot-about">Anything we should know</Label>
        <Textarea id="pilot-about" maxLength={1500} value={v.about ?? ""} onChange={(e) => setV({ ...v, about: e.target.value })} placeholder="How many people with neglect you see, what you’d want to find out" />
      </div>
      <Button type="submit" size="xl" className="self-start">Write the email</Button>
      <p role="status" className="m-0 text-[16px] text-muted-foreground">
        {opened ? <>Your mail app should be open with everything filled in. If it isn’t, write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</> : "This opens your own email with everything filled in. Nothing is sent from this page, and we don’t keep what you type here."}
      </p>
    </form>
  );
}

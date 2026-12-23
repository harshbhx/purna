// Sentences with **strong** words and [links](address) in them, kept as plain text so the page and the printed answers
// (scripts/papers/it-answers.ts) say exactly the same.

export type Bit = string | { b: string } | { a: string; to: string };

export function bits(text: string): Bit[] {
  const out: Bit[] = [];
  let at = 0;
  for (const m of text.matchAll(/\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    out.push(m[1] ? { b: m[1] } : { a: m[2], to: m[3] });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

export function Say({ children }: { children: string }) {
  return <>{bits(children).map((x, i) => (typeof x === "string" ? x : "b" in x ? <b key={i} className="font-semibold text-foreground">{x.b}</b> : <a key={i} href={x.to}>{x.a}</a>))}</>;
}

// Draws the words of a guide or a help page from the tree scripts/guides.ts makes. How they look is in styles.css, under
// "Reading"; the shapes and colours are the brand's.
import { Phone, TriangleAlert } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { words, type Block, type BoxKind, type Inline, type Page } from "@/lib/reading";
import { cn } from "@/lib/utils";
import { Explained } from "./explained";
import { FIGURES } from "./figures";

type Terms = Page["terms"];

export function Words({ of, terms = {} }: { of: Inline[]; terms?: Terms }) {
  return <>{of.map((x, i): ReactNode => {
    if (typeof x === "string") return <Fragment key={i}>{x}</Fragment>;
    switch (x[0]) {
      case "b": return <strong key={i}><Words of={x.slice(1) as Inline[]} terms={terms} /></strong>;
      case "i": return <em key={i}><Words of={x.slice(1) as Inline[]} terms={terms} /></em>;
      case "code": return <code key={i}>{x[1]}</code>;
      case "br": return <br key={i} />;
      case "a": return <a key={i} href={x[1]}><Words of={x.slice(2) as Inline[]} /></a>;
      case "term": { const t = terms[x[1]]; return t ? <Explained key={i} slug={x[1]} name={t[0]} short={t[1]}>{x[2]}</Explained> : <Fragment key={i}>{x[2]}</Fragment>; }
    }
  })}</>;
}

const ICON: Partial<Record<BoxKind, ReactNode>> = { caution: <Phone aria-hidden="true" />, warning: <TriangleAlert aria-hidden="true" /> };

function Piece({ b, terms }: { b: Block; terms: Terms }) {
  switch (b[0]) {
    case "h2": return <h2 id={b[1]}><Words of={b[2]} /></h2>;
    case "h3": return <h3 id={b[1]}><Words of={b[2]} /></h3>;
    case "p": return <p><Words of={b[1]} terms={terms} /></p>;
    case "t": return <Words of={b[1]} terms={terms} />;
    case "ul": case "ol": { const L = b[0]; return <L>{b[1].map((li, i) => <li key={i}><Pieces list={li} terms={terms} /></li>)}</L>; }
    // On a phone each row stands by itself (styles.css), and with more than two columns each cell says which one it's from.
    // Saying the roles out loud keeps it a table for screen readers when it stops looking like one.
    case "table": return (
      <table role="table">
        <thead role="rowgroup"><tr role="row">{b[1].map((h, i) => <th key={i} role="columnheader" scope="col"><Words of={h} /></th>)}</tr></thead>
        <tbody role="rowgroup">
          {b[2].map((r, i) => <tr key={i} role="row">{r.map((c, j) => (j === 0 ? <th key={j} role="rowheader" scope="row"><Words of={c} terms={terms} /></th> : <td key={j} role="cell" data-h={r.length > 2 ? words(b[1][j]) : undefined}><Words of={c} terms={terms} /></td>))}</tr>)}
        </tbody>
      </table>
    );
    case "box": return (
      <div className={cn("reading-box", `reading-${b[1]}`)} role={b[1] === "caution" ? "note" : undefined}>
        {ICON[b[1]] && <span className="reading-icon">{ICON[b[1]]}</span>}
        <div>{b[2] && <p className="reading-box-h"><Words of={b[2]} /></p>}<Pieces list={b[3]} terms={terms} /></div>
      </div>
    );
    case "fig": {
      const f = FIGURES[b[1]];
      if (!f) return null;
      return (
        <figure className={cn(f.bare && "reading-bare", f.narrow && "reading-narrow")}>
          {f.live ? <f.Draw /> : <div role="img" aria-label={b[2]}><f.Draw /></div>}
          {b[3] && <figcaption><Words of={b[3]} /></figcaption>}
        </figure>
      );
    }
    case "pre": return <pre tabIndex={0}><code>{b[1]}</code></pre>;
  }
}

export function Pieces({ list, terms = {} }: { list: Block[]; terms?: Terms }) {
  return <>{list.map((b, i) => <Piece key={i} b={b} terms={terms} />)}</>;
}

/** `size`: a guide is set a little larger than a help page. */
export function Prose({ blocks, terms, size = "help", className }: { blocks: Block[]; terms?: Terms; size?: "guide" | "help"; className?: string }) {
  return <div className={cn("reading", size === "guide" && "reading-large", className)}><Pieces list={blocks} terms={terms} /></div>;
}

// Reads a shader and turns it into a function that runs here, without a graphics chip, and counts its own work: how many
// sums a point of the picture takes, how many of them are hard ones (a root, a power, a sine, a division), and how often it
// reads a picture. It knows the part of GLSL that Purna's shaders are written in, and stops at anything it hasn't met.
//
// What it counts is close to what a chip's own compiler makes of the same lines: a product and the sum it goes into are one
// step, and whatever is the same for a whole draw is worked out once and costs a point nothing. It doesn't look for the same
// sum written twice, so it's a little on the high side.

export interface Work { sums: number; hard: number; reads: number }
export type Value = number | boolean | number[] | Value[] | Reader;
/** A picture a shader reads: what it holds at a place. */
export type Reader = (at: number[]) => number[];
export interface Shader {
  uniforms: Map<string, string>;
  /** What comes in and goes out, each with its type; `flat` ones are the same all over a triangle. */
  ins: { name: string; type: string; flat: boolean }[]; outs: { name: string; type: string; flat: boolean }[];
  /** Runs it once. Null where it gives up on the point ("discard"). */
  run: (given: Record<string, Value>) => Record<string, Value> | null;
  /** What all runs so far have cost, and each function's own share. */
  work: Work; by: Map<string, Work>;
}

const TOKEN = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|((?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[fuFU]?)|([A-Za-z_]\w*)|(<=|>=|==|!=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|<<|>>|[-+*/%<>=!&|^?:;,.(){}[\]])/y;
const SIZE: Record<string, number> = { float: 1, int: 1, uint: 1, bool: 1, vec2: 2, vec3: 3, vec4: 4, ivec2: 2, ivec3: 3, ivec4: 4, mat2: 4, mat3: 9, mat4: 16 };
const SKIP = new Set(["highp", "mediump", "lowp", "in", "const", "centroid", "smooth"]), PLACE = "xyzwrgbastpq";
const BINDS: Record<string, number> = { "||": 1, "&&": 2, "|": 3, "&": 4, "==": 5, "!=": 5, "<": 6, ">": 6, "<=": 6, ">=": 6, "<<": 7, ">>": 7, "+": 8, "-": 8, "*": 9, "/": 9, "%": 9 };

/** A piece of a sum: its JavaScript, its type, and when it's known: 0 when it's compiled, 1 for a whole draw, 2 at each point. */
interface Piece { js: string; type: string; when: 0 | 1 | 2; product?: boolean }

const pairs = (f: (a: number, b: number) => number) => (a: any, b: any): any => typeof a === "number" ? (typeof b === "number" ? f(a, b) : b.map((y: number) => f(a, y))) : typeof b === "number" ? a.map((x: number) => f(x, b)) : a.map((x: number, i: number) => f(x, b[i]));
const each = (f: (a: number) => number) => (a: any): any => (typeof a === "number" ? f(a) : a.map(f));
const triples = (f: (a: number, b: number, c: number) => number) => (a: any, b: any, c: any): any => {
  const n = [a, b, c].find((v) => typeof v !== "number")?.length, at = (v: any, i: number) => (typeof v === "number" ? v : v[i]);
  return n ? Array.from({ length: n }, (_, i) => f(at(a, i), at(b, i), at(c, i))) : f(a, b, c);
};
const dot = (a: any, b: any): number => (typeof a === "number" ? a * b : a.reduce((s: number, x: number, i: number) => s + x * b[i], 0));
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), b), round_ = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mul = pairs((a, b) => a * b), scaled = (a: any, k: number) => each((x) => x * k)(a);
/** Matrices are kept as WebGL has them: column after column. */
const by = (a: number[], b: number[], n: number): number[] => {
  const out: number[] = [], rows = a.length / n, cols = b.length / n;
  if (b.length === n) { for (let r = 0; r < n; r++) { let s = 0; for (let c = 0; c < n; c++) s += a[c * n + r] * b[c]; out.push(s); } return out; }
  if (a.length === n) { for (let c = 0; c < n; c++) { let s = 0; for (let r = 0; r < n; r++) s += a[r] * b[c * n + r]; out.push(s); } return out; }
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { let s = 0; for (let k = 0; k < n; k++) s += a[k * n + r] * b[c * n + k]; out.push(s); }
  return out;
};

/** GLSL's own functions: what each does, its type (as wide as its widest part unless it says otherwise), and what it costs for `n` numbers. */
type Cost = (n: number, args: Piece[]) => [sums: number, hard?: number, reads?: number];
const set01 = (a: Piece[]) => /^0\.?0*$/.test(a[1].js) && /^1\.?0*$/.test(a[2].js);
const OWN: Record<string, { f: (...a: any[]) => any; cost: Cost; type?: string }> = {
  abs: { f: each(Math.abs), cost: () => [0] }, sign: { f: each(Math.sign), cost: (n) => [2 * n] }, floor: { f: each(Math.floor), cost: (n) => [n] }, fract: { f: each((x) => x - Math.floor(x)), cost: (n) => [2 * n] },
  sqrt: { f: each(Math.sqrt), cost: (n) => [0, n] }, inversesqrt: { f: each((x) => 1 / Math.sqrt(x)), cost: (n) => [0, n] }, exp: { f: each(Math.exp), cost: (n) => [n, n] }, exp2: { f: each((x) => 2 ** x), cost: (n) => [0, n] }, log2: { f: each(Math.log2), cost: (n) => [0, n] },
  sin: { f: each(Math.sin), cost: (n) => [n, n] }, cos: { f: each(Math.cos), cost: (n) => [n, n] }, atan: { f: pairs(Math.atan2), cost: (n) => [18 * n, n] }, pow: { f: pairs((a, b) => a ** b), cost: (n) => [n, 2 * n] },
  min: { f: pairs(Math.min), cost: (n) => [n] }, max: { f: pairs(Math.max), cost: (n) => [n] }, mod: { f: pairs((a, b) => a - b * Math.floor(a / b)), cost: (n) => [3 * n] }, step: { f: pairs((e, x) => (x < e ? 0 : 1)), cost: (n) => [n] },
  clamp: { f: triples(clamp), cost: (n, a) => [set01(a) ? 0 : 2 * n] },                    // between 0 and 1 is a switch on the sum before it
  mix: { f: triples((a, b, t) => a + (b - a) * t), cost: (n, a) => [a[0].when < 2 && a[1].when < 2 ? n : 2 * n] },
  smoothstep: { f: triples(round_), cost: (n, a) => (a[0].when < 2 && a[1].when < 2 ? [4 * n] : [6 * n, n]) },
  dot: { f: dot, type: "float", cost: (_, a) => [SIZE[a[0].type]] }, length: { f: (a) => Math.sqrt(dot(a, a)), type: "float", cost: (_, a) => [SIZE[a[0].type], 1] }, distance: { f: (a, b) => Math.hypot(...a.map((x: number, i: number) => x - b[i])), type: "float", cost: (_, a) => [2 * SIZE[a[0].type], 1] },
  normalize: { f: (a) => scaled(a, 1 / Math.sqrt(dot(a, a))), cost: (n) => [2 * n, 1] }, cross: { f: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], cost: () => [6] },
  reflect: { f: (i, n) => { const d = 2 * dot(n, i); return i.map((x: number, k: number) => x - d * n[k]); }, cost: (n) => [2 * n + 1] },
  dFdx: { f: each(() => 0), cost: (n) => [n] }, dFdy: { f: each(() => 0), cost: (n) => [n] }, fwidth: { f: each(() => 1e-3), cost: (n) => [3 * n] },
  transpose: { f: (m: number[]) => { const n = Math.sqrt(m.length); return m.map((_, i) => m[(i % n) * n + Math.floor(i / n)]); }, cost: () => [0] },
  texture: { f: (s: Reader, at: number[]) => s(at), type: "vec4", cost: () => [0, 0, 1] }, textureLod: { f: (s: Reader, at: number[]) => s(at), type: "vec4", cost: () => [0, 0, 1] },
};
const GAVE_UP = Symbol("discard");

/** `flags`: names that count as defined, for a shader with parts that are switched on or off. */
export function shader(source: string, flags: Record<string, string> = {}): Shader {
  // ---- into words, with #define and #ifdef on the way
  const words: string[] = [], known = new Map<string, string[]>(Object.entries(flags).map(([k, v]) => [k, cut(v)])), on: boolean[] = [];
  function cut(line: string): string[] {
    const out: string[] = [];
    TOKEN.lastIndex = 0;
    while (TOKEN.lastIndex < line.length) {
      const at = TOKEN.lastIndex, m = TOKEN.exec(line);
      if (!m) throw new Error(`not GLSL that's known here: ${line.slice(at, at + 40)}`);
      const w = m[1] ?? m[2] ?? m[3];
      if (w) { const as = known.get(w); if (as) out.push(...as); else out.push(w); }
    }
    return out;
  }
  let text = "";
  const flush = () => { words.push(...cut(text)); text = ""; };
  for (const line of source.split("\n")) {
    const m = /^\s*#\s*(\w+)\s*(\w*)\s*(.*)$/.exec(line);
    if (!m) { if (!on.includes(false)) text += `${line}\n`; continue; }
    flush();
    if (m[1] === "ifdef") on.push(known.has(m[2])); else if (m[1] === "ifndef") on.push(!known.has(m[2])); else if (m[1] === "else") on.push(!on.pop()); else if (m[1] === "endif") on.pop();
    else if (m[1] === "define" && !on.includes(false)) known.set(m[2], cut(m[3])); else if (m[1] !== "version" && m[1] !== "define") throw new Error(`#${m[1]} isn't known here`);
  }
  flush();

  // ---- into JavaScript, a statement at a time, keeping count
  let p = 0, here = "", tally: [number, number, number] = [0, 0, 0];
  const uniforms = new Map<string, string>(), ins: Shader["ins"] = [], outs: Shader["outs"] = [], functions = new Map<string, { type: string }>(), scopes: Map<string, { type: string; when: 0 | 1 | 2 }>[] = [new Map([["gl_Position", { type: "vec4", when: 2 }], ["gl_FragCoord", { type: "vec4", when: 2 }], ["gl_FrontFacing", { type: "bool", when: 2 }]])], globals: string[] = [], fixed: string[] = [], bodies: string[] = [];
  const now = () => words[p], fail = (why: string): never => { throw new Error(`${why}: ${words.slice(Math.max(0, p - 12), p + 6).join(" ")}`); };
  const take = (w?: string) => { if (w !== undefined && words[p] !== w) fail(`wanted "${w}"`); return words[p++]; };
  const find = (name: string) => { for (let i = scopes.length - 1; i >= 0; i--) { const v = scopes[i].get(name); if (v) return v; } return fail(`no such name as ${name}`); };
  const pay = (when: number, sums: number, hard = 0, reads = 0) => { if (when === 2) { tally[0] += sums; tally[1] += hard; tally[2] += reads; } };
  const latest = (...a: Piece[]) => Math.max(...a.map((x) => x.when)) as 0 | 1 | 2;
  const widest = (a: Piece[]) => a.reduce((x, y) => (SIZE[y.type] > SIZE[x.type] ? y : x)).type;
  const isType = (w: string) => w in SIZE || w === "sampler2D" || w === "samplerCube" || w === "void";

  /** A sum on two pieces. A product that goes straight into a sum is one step with it. */
  function pair(op: string, a: Piece, b: Piece): Piece {
    const when = latest(a, b), mats = a.type.startsWith("mat") || b.type.startsWith("mat");
    if (op === "*" && mats && a.type !== "float" && b.type !== "float") {
      const n = Number((a.type.startsWith("mat") ? a.type : b.type).slice(3)), type = a.type.startsWith("vec") ? a.type : b.type;
      pay(when, (SIZE[a.type] * SIZE[b.type]) / n);
      return { js: `by(${a.js},${b.js},${n})`, type, when };
    }
    const type = widest([a, b]), n = SIZE[type], one = SIZE[a.type] === 1 && SIZE[b.type] === 1;
    if (["==", "!=", "<", ">", "<=", ">=", "&&", "||"].includes(op)) { pay(when, 1); return { js: `(${a.js}${op === "==" ? "===" : op === "!=" ? "!==" : op}${b.js})`, type: "bool", when }; }
    if (["&", "|", "<<", ">>", "%"].includes(op)) { pay(when, 1); return { js: `(${a.js}${op}${b.js})`, type, when }; }
    const joined = (op === "+" || op === "-") && ((a.product && a.when === 2) || (b.product && b.when === 2));
    if (op === "/") { pay(when, a.when === 0 && a.js === "1" ? 0 : n, 0); if (b.when === 2) pay(2, 0, SIZE[b.type]); } else pay(when, joined ? 0 : n);
    if (one) return { js: op === "/" && type === "int" ? `Math.trunc(${a.js}/${b.js})` : `(${a.js}${op}${b.js})`, type, when, product: op === "*" || op === "/" };
    return { js: `${{ "+": "add", "-": "sub", "*": "mul", "/": "div" }[op]}(${a.js},${b.js})`, type, when, product: op === "*" || op === "/" };
  }

  function whole(): Piece {                                                                 // a sum, or a choice between two
    const c = sum(1);
    if (now() !== "?") return c;
    take("?");
    const a = whole();
    take(":");
    const b = whole(), when = latest(c, a, b);
    pay(when, SIZE[a.type]);
    return { js: `(${c.js}?${a.js}:${b.js})`, type: a.type, when };
  }
  function sum(least: number): Piece {
    let a = single();
    while (BINDS[now()] >= least) { const op = take(); a = pair(op, a, sum(BINDS[op] + 1)); }
    return a;
  }
  function single(): Piece {
    if (now() === "-") { take(); const a = single(); return { ...a, js: SIZE[a.type] === 1 ? `(-${a.js})` : `scaled(${a.js},-1)` }; }
    if (now() === "+") { take(); return single(); }
    if (now() === "!") { take(); const a = single(); return { js: `(!${a.js})`, type: "bool", when: a.when }; }
    return after(first());
  }
  function first(): Piece {
    const w = take();
    if (w === "(") { const a = whole(); take(")"); return { ...a, js: `(${a.js})` }; }
    if (/^[\d.]/.test(w)) return { js: String(Number(w.replace(/[fu]$/i, ""))), type: /[.eE]/.test(w) ? "float" : "int", when: 0 };
    if (w === "true" || w === "false") return { js: w, type: "bool", when: 0 };
    if (now() !== "(") { const v = find(w); return { js: `$${w}`, ...v }; }
    take("(");
    const args: Piece[] = [];
    while (now() !== ")") { args.push(whole()); if (now() === ",") take(); }
    take(")");
    const js = args.map((a) => a.js).join(","), when = args.length ? latest(...args) : 0;
    if (w in SIZE) return made(w, args, when);
    const f = functions.get(w);
    if (f) return { js: `f_${w}(${js})`, type: f.type, when: 2 };
    const o = OWN[w] ?? fail(`no such function as ${w}`), type = o.type ?? widest(args);
    if (w === "atan" && args.length === 1) args.push({ js: "1", type: "float", when: 0 });
    pay(o === OWN.texture || o === OWN.textureLod ? 2 : when, ...(o.cost(SIZE[type], args) as [number, number, number]));
    return { js: `own.${w}(${args.map((a) => a.js).join(",")})`, type, when: o === OWN.texture || o === OWN.textureLod ? 2 : when };
  }
  /** vec3(…), mat2(…), float(…), int(…): numbers put side by side. */
  function made(type: string, args: Piece[], when: 0 | 1 | 2): Piece {
    const n = SIZE[type], a = args[0];
    if (n === 1) { pay(when, a.type === type ? 0 : 1); return { js: type === "int" ? `Math.trunc(${a.js})` : type === "bool" ? `!!${a.js}` : `Number(${a.js})`, type, when }; }
    if (type.startsWith("mat")) {
      const k = Number(type[3]);
      if (args.length === 1 && a.type.startsWith("mat")) return { js: `part(${a.js},${a.type[3]},${k})`, type, when };
      if (args.length === 1) return { js: `diagonal(${a.js},${k})`, type, when };
    } else if (args.length === 1 && SIZE[a.type] === 1) return { js: `new Array(${n}).fill(Number(${a.js}))`, type, when };
    return { js: args.every((q) => SIZE[q.type] === 1) ? `[${args.map((q) => q.js).join(",")}]` : `[${args.map((q) => (SIZE[q.type] === 1 ? q.js : `...${q.js}`)).join(",")}]${args.length === 1 ? `.slice(0,${n})` : ""}`, type, when };
  }
  /** What follows a name: .xyz, [i]. */
  function after(a: Piece): Piece {
    for (;;) {
      if (now() === ".") {
        take();
        const at = [...take()].map((c) => PLACE.indexOf(c) % 4);
        a = { js: at.length === 1 ? `${a.js}[${at[0]}]` : `pick(${a.js},${at.join(",")})`, type: at.length === 1 ? "float" : `vec${at.length}`, when: a.when };
      } else if (now() === "[") {
        take();
        const i = whole();
        take("]");
        const list = /^(.*)\[\d+\]$/.exec(a.type), when = latest(a, i);
        a = list ? { js: `${a.js}[${i.js}]`, type: list[1], when } : a.type.startsWith("mat") ? { js: `column(${a.js},${a.type[3]},${i.js})`, type: `vec${a.type[3]}`, when } : { js: `${a.js}[${i.js}]`, type: "float", when };
      } else return a;
    }
  }

  /** Runs `body` and gives back its lines with what they cost in front. */
  function counted(body: () => string): string {
    const was = tally;
    tally = [0, 0, 0];
    const js = body(), cost = tally.some(Boolean) ? `pay("${here}",${tally.join(",")});` : "";
    tally = was;
    return cost + js;
  }
  const block = (): string => counted(() => {
    if (now() !== "{") return statement();
    take("{");
    scopes.push(new Map());
    let js = "";
    while (now() !== "}") js += statement();
    take("}");
    scopes.pop();
    return js;
  });

  function declared(type: string, isConst: boolean): string {
    let js = "";
    do {
      if (now() === ",") take();
      const name = take();
      let list = 0;
      if (now() === "[") { take(); list = Number(whole().js); take("]"); }
      let v: Piece = { js: "undefined", type, when: 2 };
      if (now() === "=") { take(); v = whole(); }
      // A name that's written to again isn't fixed for the whole draw any more: only const ones are taken to be.
      scopes[scopes.length - 1].set(name, { type: list ? `${type}[${list}]` : type, when: isConst || steady(name) ? v.when : 2 });
      js += `let $${name}=${v.js};`;
    } while (now() === ",");
    take(";");
    return js;
  }
  /** Whether a name just declared is never written to again in its block: then it's as fixed as what it was made from. */
  function steady(name: string): boolean {
    let deep = 0;
    for (let i = p; i < words.length && deep >= 0; i++) {
      if (words[i] === "{") deep++; else if (words[i] === "}") deep--;
      if (words[i] !== name || words[i - 1] === ".") continue;
      let j = i + 1;
      if (words[j] === ".") j += 2;
      if (["=", "+=", "-=", "*=", "/=", "++", "--"].includes(words[j]) || words[i - 1] === "++" || words[i - 1] === "--") return false;
    }
    return true;
  }

  function statement(): string {
    const w = now();
    if (w === "{") return `{${block()}}`;
    if (w === ";") { take(); return ""; }
    if (w === "if") {
      take(); take("(");
      const c = whole();
      take(")");
      pay(c.when, 1);
      let js = `if(${c.js}){${block()}}`;
      if (now() === "else") { take(); js += `else{${block()}}`; }
      return js;
    }
    if (w === "for") {
      take(); take("(");
      scopes.push(new Map());
      const start = declared((now() === "const" && take(), take()), false);
      const names = [...scopes[scopes.length - 1].keys()];
      for (const n of names) scopes[scopes.length - 1].get(n)!.when = 2;
      let test = "", step = "";
      const js = counted(() => { test = whole().js; take(";"); step = change(); take(")"); pay(2, 2); return block(); });
      scopes.pop();
      return `{${start}for(;${test};${step}){${js}}}`;
    }
    if (w === "return") { take(); if (now() === ";") { take(); return "return;"; } const v = whole(); take(";"); return `return ${v.js};`; }
    if (w === "break" || w === "continue") { take(); take(";"); return `${w};`; }
    if (w === "discard") { take(); take(";"); return "throw GAVE_UP;"; }
    let isConst = false;
    while (SKIP.has(now())) isConst = take() === "const" || isConst;
    if (isType(now()) && words[p + 1] !== "(") return declared(take(), isConst);
    const js = change();
    take(";");
    return `${js};`;
  }
  /** x = …, x.y += …, i++, or a function called for what it does. */
  function change(): string {
    if (now() === "++" || now() === "--") { const op = take(), n = take(); return `$${n}${op}`; }
    const name = now();
    if (words[p + 1] === "(") return whole().js;
    take();
    const v = find(name);
    let at: number[] | null = null, type = v.type;
    if (now() === ".") { take(); at = [...take()].map((c) => PLACE.indexOf(c) % 4); type = at.length === 1 ? "float" : `vec${at.length}`; }
    const op = take();
    if (op === "++" || op === "--") { pay(2, 1); return `$${name}${op}`; }
    if (!["=", "+=", "-=", "*=", "/="].includes(op)) fail("wanted something to be set");
    let to = whole();
    if (op !== "=") to = pair(op[0], { js: at ? (at.length === 1 ? `$${name}[${at[0]}]` : `pick($${name},${at.join(",")})`) : `$${name}`, type, when: 2 }, to);
    return at ? `$${name}=put($${name},[${at.join(",")}],${to.js})` : `$${name}=${to.js}`;
  }

  while (p < words.length) {
    if (now() === "precision") { while (take() !== ";"); continue; }
    if (now() === ";") { take(); continue; }
    let flat = false, way = "";
    for (;;) {
      const w = now();
      if (w === "flat") { flat = true; take(); } else if (w === "in" || w === "out" || w === "uniform" || w === "const") { way = take(); } else if (SKIP.has(w)) take(); else break;
    }
    const type = take();
    if (!isType(type)) fail("wanted a type");
    if (way === "uniform" || way === "in" || way === "out") {
      do {
        if (now() === ",") take();
        const name = take();
        let full = type;
        if (now() === "[") { take(); full = `${type}[${whole().js}]`; take("]"); }
        if (way === "uniform") uniforms.set(name, full); else (way === "in" ? ins : outs).push({ name, type, flat });
        scopes[0].set(name, { type: full, when: way === "uniform" ? 1 : 2 });
        globals.push(name);
      } while (now() === ",");
      take(";");
      continue;
    }
    if (words[p + 1] !== "(") { fixed.push(declared(type, way === "const")); continue; }
    const name = take();
    take("(");
    here = name;
    functions.set(name, { type });
    scopes.push(new Map());
    const params: string[] = [];
    while (now() !== ")") {
      while (SKIP.has(now())) take();
      const t = take();
      if (t === "void") continue;
      const n = take();
      scopes[scopes.length - 1].set(n, { type: t, when: 2 });
      params.push(`$${n}`);
      if (now() === ",") take();
    }
    take(")");
    bodies.push(`function f_${name}(${params.join(",")}){${block()}}`);
    scopes.pop();
  }

  const work: Work = { sums: 0, hard: 0, reads: 0 }, share = new Map<string, Work>();
  const pays = (who: string, sums: number, hard: number, reads: number) => {
    let w = share.get(who);
    if (!w) share.set(who, (w = { sums: 0, hard: 0, reads: 0 }));
    for (const q of [w, work]) { q.sums += sums; q.hard += hard; q.reads += reads; }
  };
  const tools = {
    by, dot, scaled, mul, add: pairs((a, b) => a + b), sub: pairs((a, b) => a - b), div: pairs((a, b) => a / b), GAVE_UP, pay: pays, own: Object.fromEntries(Object.entries(OWN).map(([k, v]) => [k, v.f])),
    pick: (a: number[], ...at: number[]) => at.map((i) => a[i]), put: (a: number[] | undefined, at: number[], v: any) => { const b = a ? [...a] : [0, 0, 0, 0]; at.forEach((k, i) => { b[k] = typeof v === "number" ? v : v[i]; }); return b; },
    column: (m: number[], n: number, i: number) => m.slice(i * n, i * n + n), part: (m: number[], from: number, to: number) => Array.from({ length: to * to }, (_, i) => m[Math.floor(i / to) * from + (i % to)]), diagonal: (v: number, n: number) => Array.from({ length: n * n }, (_, i) => (i % (n + 1) ? 0 : v)),
  };
  const names = [...globals, "gl_Position", "gl_FragCoord", "gl_FrontFacing"], made_ = new Function(...Object.keys(tools), `"use strict";${fixed.join("")}let ${names.map((n) => `$${n}`).join(",")};${bodies.join("\n")}
return (g)=>{${names.map((n) => `$${n}=g.${n};`).join("")}try{f_main();}catch(e){if(e===GAVE_UP)return null;throw e;}return {${[...outs.map((o) => o.name), "gl_Position"].map((n) => `${n}:$${n}`).join(",")}};};`);
  return { uniforms, ins, outs, work, by: share, run: made_(...Object.values(tools)) as Shader["run"] };
}

/** What a shader has cost since it was last asked, and starts again from nothing. */
export function since(s: Shader): Work {
  const w = { ...s.work };
  s.work.sums = s.work.hard = s.work.reads = 0;
  s.by.clear();
  return w;
}

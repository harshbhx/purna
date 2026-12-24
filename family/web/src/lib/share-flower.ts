// The flower of a round as a picture, for the family's chat. Drawn on this device with a canvas; nothing is uploaded.
import { MARK, MARK_ANGLES, petalFor, type Petal } from "./flower";
import { SITE } from "./facts";

const NIGHT = "#2a1140", LINE = "rgba(255,255,255,0.62)", MARIGOLD = "#ffb11a";

/** Breaks a line of words so each piece fits. */
function fit(c: CanvasRenderingContext2D, words: string, width: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of words.split(" ")) {
    const next = line ? `${line} ${w}` : w;
    if (line && c.measureText(next).width > width) { out.push(line); line = w; } else line = next;
  }
  return line ? [...out, line] : out;
}

/** A square-ish picture, 1080 by 1350, that reads well in a chat: the flower, one sentence, the day, that it's practice and not a
 *  test (whoever gets it sees nothing else), and where it's from. */
export async function drawFlower(petals: Petal[], sentence: string, day: string, notTest: string): Promise<Blob> {
  const W = 1080, H = 1350, cv = document.createElement("canvas"), c = cv.getContext("2d")!;
  cv.width = W;
  cv.height = H;
  await Promise.all(["800 64px 'Gabarito Variable'", "400 34px 'Atkinson Hyperlegible Next Variable'"].map((f) => document.fonts?.load(f, "purna 123").catch(() => [])));
  c.fillStyle = NIGHT;
  c.fillRect(0, 0, W, H);
  const petal = (angle: number, x: number, y: number, size: number, draw: () => void) => {
    c.save();
    c.translate(x, y);
    c.scale(size / 100, size / 100);
    c.translate(50, 50);
    c.rotate((angle * Math.PI) / 180);
    c.translate(-50, -50);
    draw();
    c.restore();
  };
  const shape = new Path2D(petalFor(petals.length)), size = 720, left = (W - size) / 2, top = 96;
  for (const p of petals) petal(p.angle, left, top, size, () => {
    if (p.found) { c.fillStyle = p.side === "L" ? MARIGOLD : "#fff"; c.fill(shape); return; }
    c.strokeStyle = LINE;
    c.lineWidth = petals.length > 16 ? 0.7 : 1.1;
    c.lineCap = "round";
    c.setLineDash(petals.length > 16 ? [2.2, 1.8] : [3.4, 2.8]);
    c.stroke(shape);
  });
  c.textAlign = "center";
  c.fillStyle = "#fff";
  c.font = "800 62px 'Gabarito Variable', 'Mukta', 'Mukta Vaani', sans-serif";
  const lines = fit(c, sentence, W - 170);
  lines.forEach((l, i) => c.fillText(l, W / 2, 930 + i * 72));
  c.font = "400 36px 'Atkinson Hyperlegible Next Variable', 'Mukta', 'Mukta Vaani', sans-serif";
  c.fillStyle = "#d3c4e4";
  c.fillText(day, W / 2, 930 + lines.length * 72 + 14);
  c.fillText(notTest, W / 2, 930 + lines.length * 72 + 62);
  // The mark, the name and the address, along the foot.
  const mark = new Path2D(MARK);
  MARK_ANGLES.forEach((a, i) => petal(a, 84, H - 142, 64, () => { c.fillStyle = i < 4 ? "#fff" : MARIGOLD; c.fill(mark); }));
  c.textAlign = "left";
  c.fillStyle = "#fff";
  c.font = "800 52px 'Gabarito Variable', sans-serif";
  c.fillText("purna", 166, H - 92);
  c.textAlign = "right";
  c.font = "400 34px 'Atkinson Hyperlegible Next Variable', sans-serif";
  c.fillStyle = "#d3c4e4";
  c.fillText(SITE.replace(/^https?:\/\//, ""), W - 84, H - 97);
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/png"));
}

/** Hands the picture to the phone's share menu; where there is none, saves it. "sent" when someone chose where to send it. */
export async function shareFlower(petals: Petal[], sentence: string, day: string, notTest: string, line: string): Promise<"sent" | "saved" | "closed"> {
  const file = new File([await drawFlower(petals, sentence, day, notTest)], "purna-flower.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text: line }); return "sent"; } catch (e) { if ((e as Error).name === "AbortError") return "closed"; }
  }
  const a = document.createElement("a"), url = URL.createObjectURL(file);
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "saved";
}

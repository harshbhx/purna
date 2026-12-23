// What's on paper, laid out as the sheets themselves: the poster, all four pages of the leaflet, and what Purna writes its own letters
// with. Harsh's card turns round when it's pressed, like the plate on the home page.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Look } from "./look";
import { PAPER, type Sheet } from "./pack";

/** Paper lies in light that comes from the left, like everything else on Purna's table. */
const LIES = "shadow-[14px_22px_44px_-18px_rgb(23_10_38/0.45)]";
const sheet = (id: string) => PAPER.find((p) => p.id === id)!;

/** A sheet's name, a line about it, and its files. `wide`: over the sheet instead of beside it, with the files at the far end. */
function Take({ s, big = false, wide = false }: { s: Sheet; big?: boolean; wide?: boolean }) {
  return (
    <div className={cn(wide && "lg:flex lg:items-end lg:justify-between lg:gap-12")}>
      <div>
        <h3 className={cn("display m-0 text-balance", big ? "max-w-[14ch] text-[clamp(30px,3.4vw,44px)]" : "text-[25px] leading-[1.12]", wide && "max-w-none")}>{s.name}</h3>
        <p className={cn("m-0 mt-3 text-pretty text-muted-foreground", big ? "max-w-[40ch] text-[19px]" : "max-w-[34ch] text-[18px]", wide && "max-w-[56ch]")}>{s.line}</p>
      </div>
      <div className={cn("mt-5 flex flex-wrap gap-3", wide && "lg:mt-0 lg:shrink-0")}>{s.files.map(([label, f], i) => <Button key={f} asChild size="lg" variant={big && !i ? "default" : "outline"} className="px-6"><a href={`/logos/paper/${f}`} download aria-label={`${s.name}: ${label}`}>{label}</a></Button>)}</div>
    </div>
  );
}

/** Two of Harsh's cards. The edge of the card cuts the flower in half; press them, and the left one turns round and slides up to the
 *  other: its lit half was on the back. */
function Cards() {
  const [whole, setWhole] = useState(false), face = "absolute inset-0 [backface-visibility:hidden]", moves = "transition-transform duration-[900ms] ease-out-soft", size = { w: 900, h: 516, now: true };
  return (
    <figure className="m-0">
      <button type="button" aria-pressed={whole} aria-label="Turn one of the two cards round" onClick={() => setWhole((v) => !v)} className="grid w-full cursor-pointer grid-cols-2 focus-visible:outline-offset-8">
        <span className={cn("block [perspective:1600px]", moves)} style={{ transform: whole ? undefined : "translateX(-1.4%)" }}>
          <span className={cn("relative block aspect-[89/51] [transform-style:preserve-3d]", moves)} style={{ transform: whole ? "rotateY(-180deg)" : undefined }}>
            <span className={cn(face, LIES)}><Look src="paper/small/purna-card-front" alt="" {...size} /></span>
            <span className={cn(face, LIES, "[transform:rotateY(180deg)]")}><Look src="paper/small/purna-card-back" alt="" {...size} /></span>
          </span>
        </span>
        <span className={cn("block", LIES, moves)} style={{ transform: whole ? undefined : "translateX(1.4%)" }}><Look src="paper/small/purna-card-front" alt="" {...size} /></span>
      </button>
      <figcaption aria-live="polite" className="mt-6 max-w-[46ch] text-[18px] text-muted-foreground">{whole ? "The other half was on the back, lit, with Harsh’s name, the address and the email. Side by side, the flower is whole." : "Two of the same card. The edge cuts the flower in half, and the side that’s missing is the left. Press them."}</figcaption>
    </figure>
  );
}
const Page = ({ src, alt, w, h, className }: { src: string; alt: string; w: number; h: number; className?: string }) => <Look src={`paper/small/purna-${src}`} alt={alt} w={w} h={h} className={cn(LIES, className)} />;

export function OnPaper() {
  return (
    <div className="mt-14 flex flex-col gap-20 md:mt-16 md:gap-28">
      <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.25fr_1fr]">
        <Page src="poster-a4" alt="The poster: Only half the plate? A big half-eaten plate, three signs of spatial neglect, and what to do." w={640} h={905} className="mx-auto max-w-[480px]" />
        <Take s={sheet("poster")} big />
      </div>
      <div>
        <Take s={sheet("leaflet")} big wide />
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-6 md:mt-12 md:grid-cols-[1fr_2fr_1fr] md:gap-x-8">
          <Page src="leaflet-1" alt="The leaflet’s cover: When they stop noticing one side. For families, after a stroke." w={480} h={681} />
          <div className={cn("col-span-2 grid grid-cols-2 max-md:order-3 md:col-span-1", LIES)}><Look src="paper/small/purna-leaflet-2" alt="Inside, on the left: It has a name, and what you might see." w={480} h={681} /><Look src="paper/small/purna-leaflet-3" alt="Inside, on the right: What helps today, in six steps." w={480} h={681} /></div>
          <Page src="leaflet-4" alt="The back: what to ask the therapist, when to call for help, and where to read more." w={480} h={681} />
        </div>
      </div>
      <div className="grid items-start gap-x-16 gap-y-8 lg:grid-cols-[1.9fr_1fr]"><Cards /><Take s={sheet("card")} big /></div>
      <div className="grid gap-x-16 gap-y-16 lg:grid-cols-2">
        <div className="grid items-end gap-x-10 gap-y-8 sm:grid-cols-[1fr_1.05fr]"><Page src="letterhead" alt="The letterhead: the logo at the top, a marigold line down the left edge, and the address at the foot." w={560} h={792} className="max-sm:max-w-[260px]" /><Take s={sheet("letterhead")} /></div>
        <div className="flex flex-col justify-between gap-8"><div className={cn("overflow-clip rounded-xl", LIES)}><Look src="paper/small/purna-signature" alt="The email signature: the flower, Harsh’s name, Founder, the address, the email and the tagline." w={860} h={256} /></div><Take s={sheet("signature")} /></div>
      </div>
    </div>
  );
}

// The pictures for social media, to look at and to take: the posts on one wall, a cover the way a network shows it, every size in a
// table, and the three stories. Press a post for its words and its description. What they are is in pack.ts.
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CopyText, Look } from "./look";
import { BIO, COVERS, POSTS, STORIES, type Post } from "./pack";

const file = (p: Post, shape: "tall" | "wide") => `/logos/posts/purna-post-${p.id}-${shape}.jpg`;
/** A plain link that's big enough for a thumb. */
const link = "inline-flex min-h-12 items-center";

export function Posts() {
  const [open, setOpen] = useState<Post | null>(null);
  return (
    <>
      <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-5 p-0 md:grid-cols-3 md:gap-x-5 md:gap-y-8 lg:grid-cols-4">
        {POSTS.map((p) => (
          <li key={p.id}>
            <button type="button" aria-haspopup="dialog" aria-label={`${p.name}: words and description`} onClick={() => setOpen(p)} className="relative block w-full cursor-pointer overflow-clip rounded-2xl after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-white/18 after:ring-inset transition-transform duration-300 ease-out-soft hover:-translate-y-1 focus-visible:outline-offset-4 md:rounded-3xl">
              <Look src={`posts/small/purna-post-${p.id}-tall`} alt="" w={540} h={675} />
            </button>
            <div className="mt-2 flex flex-col text-[17px] md:mt-1.5 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-x-4">
              <h3 className="m-0 font-sans text-[17px] font-semibold tracking-normal">{p.name}</h3>
              <span className="flex gap-4"><a href={file(p, "tall")} download className={link} aria-label={`${p.name}, tall picture`}>Tall</a><a href={file(p, "wide")} download className={link} aria-label={`${p.name}, wide picture`}>Wide</a></span>
            </div>
          </li>
        ))}
      </ul>
      <Dialog open={!!open} onOpenChange={(o) => { if (!o) setOpen(null); }}>
        {open && (
          <DialogContent className="max-w-[1040px] gap-7 lg:grid lg:grid-cols-[1fr_1.15fr] lg:gap-10" aria-describedby="post-words">
            <Look src={`posts/small/purna-post-${open.id}-tall`} alt={open.alt} w={540} h={675} className="mx-auto max-h-[46dvh] !w-auto rounded-2xl max-lg:mt-10 lg:max-h-[72dvh]" />
            <div className="flex min-w-0 flex-col items-start gap-4 lg:pt-3">
              <DialogTitle className="pr-10 text-[32px]">{open.name}</DialogTitle>
              <DialogDescription id="post-words" className="text-[18px] text-foreground [overflow-wrap:anywhere]">{open.words}</DialogDescription>
              <CopyText text={open.words}>Copy the words</CopyText>
              <p className="m-0 mt-2 text-[17px] text-muted-foreground"><b className="font-semibold text-foreground">For people who can’t see it: </b>{open.alt}</p>
              <CopyText text={open.alt}>Copy the description</CopyText>
              {open.source && <p className="m-0 mt-2 text-[17px] text-muted-foreground [overflow-wrap:anywhere]"><b className="font-semibold text-foreground">Source: </b>{open.source}</p>}
              <div className="mt-3 flex flex-wrap gap-3"><Button asChild size="lg"><a href={file(open, "tall")} download>Tall, 1080 × 1350</a></Button><Button asChild size="lg" variant="outline"><a href={file(open, "wide")} download>Wide, 1200 × 675</a></Button></div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}

/** A profile the way X and LinkedIn lay one out: the cover, the picture over its dark side, and a line about Purna to copy. */
export function Profile() {
  const x = COVERS[0];
  return (
    <div className="overflow-clip rounded-2xl bg-night-raised text-white md:rounded-3xl">
      <div className="relative">
        <Look src={`social/small/purna-cover-${x.id}`} alt="The cover: the tagline on the dark half of a home seen from above, and the lit half beside it." w={x.w} h={x.h} />
        <img src="/logos/social/purna-profile.png" alt="The profile picture: the flower on night." width={1024} height={1024} loading="lazy" decoding="async" className="absolute bottom-[-23%] left-[4%] h-auto w-[19%] rounded-full ring-[5px] ring-night-raised md:ring-[7px]" />
      </div>
      <div className="px-[4%] pt-[calc(6.5%+12px)] pb-6">
        <p className="display m-0 text-[26px]">Purna</p>
        <p className="m-0 mt-1.5 mb-5 max-w-[52ch] text-[18px]">{BIO}</p>
        <CopyText text={BIO}>Copy the bio</CopyText>
      </div>
    </div>
  );
}

export function Sizes() {
  const row = "border-t-2 border-border";
  return (
    <table className="h-full w-full border-collapse text-left text-[18px]">
      <thead className="sr-only"><tr><th scope="col">Where</th><th scope="col">Size in pixels</th><th scope="col">Download</th></tr></thead>
      <tbody>
        <tr><th scope="row" className="py-1.5 pr-4 font-semibold">Profile picture</th><td className="pr-4 whitespace-nowrap text-muted-foreground max-sm:hidden">1024 × 1024</td>
          <td className="text-right"><span className="inline-flex gap-x-5"><a href="/logos/social/purna-profile.png" download className={link} aria-label="Profile picture on night">Night</a><a href="/logos/social/purna-profile-marigold.png" download className={link} aria-label="Profile picture on marigold">Marigold</a></span></td></tr>
        {COVERS.map((c) => <tr key={c.id} className={row}><th scope="row" className="py-1.5 pr-4 font-semibold">{c.name}</th><td className="pr-4 whitespace-nowrap text-muted-foreground max-sm:hidden">{c.w} × {c.h}</td><td className="text-right"><a href={`/logos/social/purna-cover-${c.id}.jpg`} download className={link} aria-label={`Cover for ${c.name}`}>Cover</a></td></tr>)}
      </tbody>
    </table>
  );
}

export function Stories() {
  return (
    <ol className="m-0 grid list-none grid-cols-3 gap-2.5 p-0 md:gap-5">
      {STORIES.map((s, i) => (
        <li key={s.id}>
          <Look src={`stories/small/purna-story-${s.id}`} alt={s.alt} w={540} h={960} className="rounded-xl md:rounded-3xl" />
          <a href={`/logos/stories/purna-story-${s.id}.jpg`} download className={`${link} mt-1 text-[17px]`} aria-label={`Story ${i + 1}: ${s.name}`}>Story {i + 1}</a>
        </li>
      ))}
    </ol>
  );
}

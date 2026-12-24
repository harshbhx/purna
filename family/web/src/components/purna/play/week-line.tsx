// On a device with a family page: whose it is and how this week is going, on the first screen of the next round. So whoever comes back is
// known, and the page itself is one press away. When their therapist has said how much, that stands here too. The same words as on
// the page (components/family/today.tsx).
import { petalFor } from "@/lib/flower";
import { weekOf } from "@/lib/family";
import { STRINGS } from "@/lib/i18n";
import type { Lang } from "@/lib/lang";
import type { Me } from "@/lib/types";

const PETAL = petalFor(7);

export function WeekLine({ page, lang }: { page: Me; lang: Lang }) {
  const t = STRINGS[lang], w = t.week, all = page.sessions, { days, count, before } = weekOf(all.map((s) => s.startedAt));
  return (
    <a id="play-week" href="/family" className="mt-5 flex w-full items-center gap-3.5 rounded-3xl bg-[rgb(59_31_88/0.72)] px-4 py-3 text-white no-underline outline-none hover:bg-night-line focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-fit sm:pr-7">
      <svg viewBox="-4 -4 108 108" aria-hidden="true" className="size-[52px] shrink-0">
        {days.map((d, i) => <path key={d.key} d={PETAL} transform={`rotate(${(i * 360) / 7} 50 50)`} className={d.lit ? "fill-marigold" : d.today ? "fill-white/45" : "fill-white/18"} />)}
      </svg>
      <span className="min-w-0 text-[17px] leading-snug"><b className="block font-semibold">{t.practiceOf(page.patient.name)}</b>{!all.length ? w.never : count === 1 && all.length === 1 ? w.first : count ? w.days(count) : before ? w.fresh : w.none}{page.amount && <span id="play-amount" className="mt-0.5 block text-night-muted">{t.amount(page.amount.minutes, page.amount.days)}</span>}</span>
    </a>
  );
}

// What's real today, as a plain list anyone can check: every line opens the thing itself.
import { H2, Lede } from "@/components/site/parts";
import { REPO } from "@/lib/facts";

interface Line { what: string; b: string; do: string; href: string }
export const WORKS: Line[] = [
  { what: "A round", b: "Find the whole ones among the broken ones. No account, nothing to install.", do: "Play one", href: "/play" },
  { what: "The family’s page", b: "A flower and one plain sentence after every round.", do: "Open the example", href: "/family#example" },
  { what: "The therapist’s page", b: "Every search played back, and the next round to set.", do: "Open the example clinic", href: "/doctor#demo" },
  { what: "Six languages, read aloud", b: "English, Español, Français, Português, हिन्दी and ગુજરાતી. A voice says each step of a round.", do: "Pick one from the globe", href: "/" },
  { what: "No internet needed", b: "Open a round once, and from then on it works offline.", do: "Play one, then go offline", href: "/play" },
  { what: "Nothing has to be sent", b: "Switch on “Only on this device”, and a family’s page stays in that browser, for them and their therapist.", do: "Play one, then save it here", href: "/play" },
  { what: "Open code", b: "All of it, under the MIT licence.", do: "Read it on GitHub", href: REPO },
  { what: "Tests on every change", b: "The engine, the server, and the site in a real browser.", do: "See the latest runs", href: `${REPO}/actions` },
  { what: "Test results", b: "Five simulated ways of searching, thousands of rounds, and how often Purna gets it wrong.", do: "See the results", href: "/results" },
];
export const BUILT: Line[] = [
  { what: "In a headset", b: "On your own table, or in a quiet room where a headset can’t show yours. Sixteen headsets and glasses, and two phones, tried so far, all of them simulated.", do: "Look through one", href: "/look" },
  { what: "Through glasses", b: "For Snap SPECS. The first version ran in Snap’s own tools. The new one still has to.", do: "See how far it is", href: "/devices" },
];

const List = ({ list }: { list: Line[] }) => (
  <ul className="m-0 list-none p-0">
    {list.map((x) => (
      <li key={x.what} className="grid items-baseline gap-x-8 gap-y-1 border-t-2 border-border py-4 md:grid-cols-[0.8fr_1.3fr_1.15fr] md:py-5 lg:grid-cols-[0.85fr_1.7fr_0.95fr] lg:gap-x-10">
        <h3 className="display m-0 text-[25px] leading-[1.15]">{x.what}</h3>
        <p className="m-0 max-w-[54ch] text-[18.5px] text-muted-foreground">{x.b}</p>
        <p className="m-0 mt-1 text-[18.5px] font-semibold md:mt-0 md:text-right md:whitespace-nowrap"><a href={x.href} className="inline-block py-1">{x.do}</a></p>
      </li>
    ))}
  </ul>
);

export function OpenIt() {
  return (
    <>
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
        <H2 id="real-h">What’s real today</H2>
        <Lede>Open any line and check. The people in the examples are simulated players.</Lede>
      </div>
      <div className="mt-12 border-b-2 border-border md:mt-14"><List list={WORKS} /></div>
      <h3 className="display m-0 mt-14 mb-5 text-[clamp(28px,3vw,38px)]">Built, and waiting for the real thing</h3>
      <div className="border-b-2 border-border"><List list={BUILT} /></div>
    </>
  );
}

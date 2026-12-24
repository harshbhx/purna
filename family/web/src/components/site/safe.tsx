// Whatever goes wrong while a page is being drawn, nobody is left looking at an empty screen. React takes a page down when a
// part of it fails; this puts a plain one in its place, in the visitor's language, with a way on.
import { Component, type ReactNode } from "react";
import { Logo } from "@/components/brand/flower";
import { Button } from "@/components/ui/button";
import { useSite } from "./site";

export class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  render() { return this.state.broken ? <Broken /> : this.props.children; }
}

/** Uses as little as possible: whatever it uses may be what broke. */
function Broken() {
  const { t } = useSite();
  return (
    <main id="main" className="wrap flex min-h-dvh flex-col items-start gap-6 py-6">
      <a href="/" aria-label={t.nav.home} className="mb-[8vh] rounded-xl no-underline"><Logo className="h-[38px]" /></a>
      <h1 className="display m-0 max-w-[14ch] text-[clamp(40px,5.6vw,68px)] leading-[1.03] text-balance">{t.broken.h}</h1>
      <p role="alert" className="m-0 max-w-[46ch] text-[19px] leading-[1.55] text-muted-foreground md:text-[21px]">{t.broken.b}</p>
      <Button size="xl" className="mt-2" onClick={() => location.reload()}>{t.offline.again}</Button>
    </main>
  );
}

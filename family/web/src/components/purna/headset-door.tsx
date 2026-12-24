// The way into the headset from a page that plays on the screen. It's there only where this browser can open one, so nobody else
// is asked about a headset, and somebody who has one on isn't left with a flat picture of a table hanging in front of them.
import { Glasses } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/lang";
import { useStart } from "@/lib/start";
import { XR } from "@/lib/xr-text";

export function HeadsetDoor({ lang, check = false, className }: { lang: Lang; /** The next one is a check, so it is in there too. */ check?: boolean; className?: string }) {
  const { door } = useStart();
  if (door === "screen") return null;
  return <Button asChild size="xl" variant="night" className={className}><a id="into-headset" href={check ? "/xr?check" : "/xr"} className="no-underline"><Glasses className="!size-6" />{XR[lang].start}</a></Button>;
}

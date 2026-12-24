// "Try again", where a part of the page didn't arrive.
import { useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { anew } from "@/lib/part";
import { useSite } from "./site";

export function Anew(props: Omit<ComponentProps<typeof Button>, "onClick" | "children">) {
  const { t } = useSite(), [asking, setAsking] = useState(false);
  const press = () => { if (asking) return; setAsking(true); void anew().then((opens) => { if (!opens) setAsking(false); }); };
  return <Button {...props} type="button" onClick={press}>{asking ? t.code.opening : t.offline.again}</Button>;
}

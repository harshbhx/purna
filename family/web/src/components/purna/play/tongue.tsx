// The language, on the first screen of a round. A link that opens right here has no page before it where one could be picked. Purna
// still begins in English; somebody whose browser speaks another of its languages finds that one here by its own name, one press away,
// and everybody else the usual menu.
import { useState } from "react";
import { LanguageMenu } from "@/components/site/language-menu";
import { useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { browserLang, LANGS } from "@/lib/lang";

export function Tongue() {
  const { lang, setLang } = useSite(), [mine] = useState(() => browserLang());
  if (lang === "en" && mine) return <Button id="play-tongue" variant="night" lang={mine} className="h-12" onClick={() => setLang(mine)}>{LANGS.find((l) => l.code === mine)!.name}</Button>;
  return <LanguageMenu className="[&>button]:h-12" />;
}

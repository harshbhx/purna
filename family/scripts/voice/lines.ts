// Prints every line Purna says aloud, in every language, with the name its recording goes by: what record.py records.
import { LANGS } from "../../web/src/lib/lang";
import { spokenLines } from "../../web/src/lib/spoken";
import { nameOf } from "../../web/src/lib/voice";
import { learn } from "../../web/src/lib/words/learn";

for (const l of LANGS) await learn(l.code);

console.log(JSON.stringify(LANGS.map((l) => ({ lang: l.code, lines: spokenLines(l.code).map((words) => ({ name: nameOf(words), words })) }))));

import { Phone, say } from "./phone.mjs";
const p = await new Phone().join(); say("joined"); say(p.words(await p.tree(), 6)); await p.shot("first");

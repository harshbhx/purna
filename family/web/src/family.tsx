import { mountSite } from "./components/site/site";
import { getKey } from "./lib/api";
import { ownName } from "./lib/own";
import { learn } from "./lib/words/learn";
import { Family } from "./pages/Family";
import "./styles.css";

// Whoever has a page here needs the rest of its code, and the example its rounds. They're asked for together with the page's own
// questions and not one after the other, which is a second less on a slow line. What doesn't come is seen to where it's needed.
const example = /^#\/?example\b/.test(location.hash);
if (example || getKey() || ownName() !== null) void import("./pages/FamilyApp").catch(() => {});
if (example) void Promise.all([import("./lib/example"), import("../public/demo/sessions.json"), import("../public/demo/checks.json")]).catch(() => {});

mountSite(<Family />, learn);

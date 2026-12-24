// Every guide has its own HTML file with its words inside (scripts/guides.ts). This picks up the same guide's words for React,
// and only then takes the page over, so nothing on it disappears while the code arrives.
import { mountSite } from "./components/site/site";
import type { Page } from "./lib/reading";
import { Guide } from "./pages/Guide";
import "./styles.css";

const guides = import.meta.glob<Page>("./content/guides/*.md", { query: "?page", import: "default" });
const load = guides[`./content/guides/${location.pathname.split("/")[2]?.replace(/\.html$/, "")}.md`];
if (load) void load().then((page) => mountSite(<Guide page={page} />), () => { /* on a weak line it may not come: the page can be read all the same */ });

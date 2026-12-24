// One page of the help centre: like guide.tsx, for /docs/<name>.
import { mountSite } from "./components/site/site";
import type { Page } from "./lib/reading";
import { DocPage } from "./pages/Docs";
import "./styles.css";

const pages = import.meta.glob<Page>("./content/docs/*.md", { query: "?page", import: "default" });
const id = location.pathname.split("/")[2]?.replace(/\.html$/, ""), load = pages[`./content/docs/${id}.md`];
if (load) void Promise.all([load(), id === "glossary" ? import("./data/glossary").then((m) => m.GLOSSARY) : undefined]).then(([page, glossary]) => mountSite(<DocPage page={page} glossary={glossary} />), () => { /* on a weak line it may not come: the page can be read all the same */ });

/// <reference types="vite/client" />

// Made from Markdown while the site is built (scripts/guides.ts).
declare module "*.md?page" { const page: import("./lib/reading").Page; export default page; }
declare module "virtual:purna/pages" { const pages: import("./lib/reading").PageMeta[]; export default pages; }
declare module "virtual:purna/search" { const list: import("./lib/reading").Findable[]; export default list; }

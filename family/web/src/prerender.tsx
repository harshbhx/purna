// The public pages as HTML, drawn at build time by the components the browser uses (scripts/site.ts puts them in the files).
// In English, the language everyone starts in; the browser takes over from there (components/site/site.tsx, mountSite).
import { StrictMode, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { SiteProvider } from "@/components/site/site";
import { About } from "@/pages/About";
import { Brand } from "@/pages/Brand";
import { Devices } from "@/pages/Devices";
import { Families } from "@/pages/Families";
import { Home } from "@/pages/Home";
import { NotFound } from "@/pages/NotFound";
import { Science } from "@/pages/Science";
import { Therapists } from "@/pages/Therapists";
import { Updates } from "@/pages/Updates";

const PAGES: Record<string, ReactNode> = {
  "index.html": <Home />, "for-families.html": <Families />, "for-therapists.html": <Therapists />, "science.html": <Science />, "devices.html": <Devices />,
  "about.html": <About />, "updates.html": <Updates />, "brand.html": <Brand />, "404.html": <NotFound />,
};
export const draw = (file: string): string | null => (PAGES[file] ? renderToString(<StrictMode><SiteProvider>{PAGES[file]}</SiteProvider></StrictMode>) : null);

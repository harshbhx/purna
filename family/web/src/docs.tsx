import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Docs } from "./pages/Docs";
import "./styles.css";
import { VersionBanner } from "@/components/purna/version-banner";

createRoot(document.getElementById("root")!).render(<StrictMode><div className="flex flex-col"><Docs /><VersionBanner /></div></StrictMode>);

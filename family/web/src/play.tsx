import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Play } from "./pages/Play";
import "./styles.css";
import { VersionBanner } from "@/components/purna/version-banner";

createRoot(document.getElementById("root")!).render(<StrictMode><div className="flex flex-col"><Play /><VersionBanner /></div></StrictMode>);

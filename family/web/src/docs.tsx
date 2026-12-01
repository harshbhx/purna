import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Docs } from "./pages/Docs";
import "./styles.css";
import { VersionBanner } from "@/components/purna/version-banner";

createRoot(document.getElementById("root")!).render(<StrictMode><VersionBanner /><Docs /></StrictMode>);

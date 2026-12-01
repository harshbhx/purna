import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Join } from "./pages/Join";
import "./styles.css";
import { VersionBanner } from "@/components/purna/version-banner";

createRoot(document.getElementById("root")!).render(<StrictMode><VersionBanner /><Join /></StrictMode>);

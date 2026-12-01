import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Doctor } from "./pages/Doctor";
import { MotionRoot } from "./components/purna/motion-root";
import "./styles.css";
import { VersionBanner } from "@/components/purna/version-banner";

createRoot(document.getElementById("root")!).render(<StrictMode><div className="flex flex-col"><MotionRoot><Doctor /></MotionRoot><VersionBanner /></div></StrictMode>);

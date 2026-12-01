import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import demo from "../public/demo/sessions.json";
import type { SessionJson } from "./lib/types";
import { MotionRoot } from "./components/purna/motion-root";
import "./styles.css";
import { VersionBanner } from "@/components/purna/version-banner";

createRoot(document.getElementById("root")!).render(
  <StrictMode><div className="flex flex-col">
    <MotionRoot>
      <App demo={demo as unknown as SessionJson[]} />
    </MotionRoot>
    <VersionBanner />
  </div></StrictMode>,
);

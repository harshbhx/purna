import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Install } from "./pages/Install";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<StrictMode><Install /></StrictMode>);

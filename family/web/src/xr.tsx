import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Xr } from "./pages/Xr";
import "./styles.css";

createRoot(document.getElementById("root")!).render(<StrictMode><Xr /></StrictMode>);

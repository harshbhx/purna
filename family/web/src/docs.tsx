import { StrictMode, startTransition } from "react";
import { createRoot } from "react-dom/client";
import { Docs } from "./pages/Docs";
import "./styles.css";

// Rendered as a transition, so React works in small slices and yields to the browser between them: the page
// stays free of long main-thread tasks on a slow phone (Lighthouse's Total Blocking Time).
const root = createRoot(document.getElementById("root")!);
startTransition(() => root.render(<StrictMode><Docs /></StrictMode>));

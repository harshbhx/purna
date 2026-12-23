// Light and dark. The site follows the system until someone chooses in the footer; then the choice is saved on the device
// and public/theme.js applies it before the page paints.
import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
export const THEME_KEY = "purna.theme";

const systemDark = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches;

export function currentTheme(): Theme {
  const set = typeof document === "undefined" ? null : document.documentElement.getAttribute("data-theme");
  if (set === "light" || set === "dark") return set;
  return systemDark() ? "dark" : "light";
}

export function applyTheme(t: Theme): void {
  document.documentElement.setAttribute("data-theme", t);
  try { localStorage.setItem(THEME_KEY, t); } catch { /* private mode: lasts for this page */ }
}

/** The theme in use right now, kept up to date when the switch or the system setting changes it. */
export function useResolvedTheme(): Theme {
  const [theme, setTheme] = useState<Theme>("light");            // as the page is drawn ahead of time; the real one a moment later
  useEffect(() => {
    const on = () => setTheme(currentTheme());
    on();
    const mo = typeof MutationObserver !== "undefined" ? new MutationObserver(on) : null;
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = typeof matchMedia !== "undefined" ? matchMedia("(prefers-color-scheme: dark)") : null;
    mq?.addEventListener?.("change", on);
    return () => { mo?.disconnect(); mq?.removeEventListener?.("change", on); };
  }, []);
  return theme;
}

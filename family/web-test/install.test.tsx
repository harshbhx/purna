// /install: finds the computer, and says what it downloads before anything happens.
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { detectOs, Install } from "@/pages/Install";

describe("The install page", () => {
  afterEach(() => { localStorage.clear(); document.documentElement.lang = "en"; });

  it("finds the computer and says what it downloads before anything happens", async () => {
    expect(detectOs("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)")).toBe("mac");
    expect(detectOs("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("win");
    expect(detectOs("Mozilla/5.0 (Linux; Android 14)")).toBe("other");
    localStorage.setItem("purna.lang", "en");
    render(<Install />);
    expect(screen.getByRole("heading", { level: 1, name: "Open Purna in Lens Studio" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Download the zip/ }));
    expect(screen.getByText("You're about to download Purna-Lens.zip")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Download Purna-Lens.zip/ }).getAttribute("href")).toBe("/lens.zip");
  });

  it("speaks the saved language", async () => {
    localStorage.setItem("purna.lang", "fr");
    render(<SiteProvider><Install /></SiteProvider>);
    expect(await screen.findByRole("heading", { level: 1, name: "Ouvrir Purna dans Lens Studio" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("fr");
  });
});

// The install page shows the commands from our own domain, and the copy button copies exactly what is shown.
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Install } from "@/pages/Install";

const MAC = "curl -fsSL https://purna.byharsh.cv/install.sh | bash";
const WIN = "irm https://purna.byharsh.cv/install.ps1 | iex";

describe("The install commands", () => {
  afterEach(() => { localStorage.clear(); vi.restoreAllMocks(); });

  it("shows the purna.byharsh.cv command for macOS and for Windows, and nothing from raw GitHub", () => {
    localStorage.setItem("purna.lang", "en");
    const { container } = render(<Install />);
    fireEvent.click(screen.getByRole("radio", { name: /macOS/ }));
    expect(screen.getByText(MAC)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Read the script/ }).getAttribute("href")).toBe("https://purna.byharsh.cv/install.sh");
    fireEvent.click(screen.getByRole("radio", { name: /Windows/ }));
    expect(screen.getByText(WIN)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Read the script/ }).getAttribute("href")).toBe("https://purna.byharsh.cv/install.ps1");
    expect(container.innerHTML).not.toContain("raw.githubusercontent");
  });

  it("copies the command that is shown", async () => {
    localStorage.setItem("purna.lang", "en");
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<Install />);
    fireEvent.click(screen.getByRole("radio", { name: /macOS/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Copy$/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(MAC));
  });
});

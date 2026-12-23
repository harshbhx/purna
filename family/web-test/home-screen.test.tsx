// Purna on the home screen: a button where the browser has one, two plain taps to follow on an iPhone, and nothing at all
// where it can't be done or is done already.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installWay, useInstall } from "@/lib/install";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1";
const nav = (userAgent: string, more: object = {}) => ({ userAgent, maxTouchPoints: 5, ...more });
function Show() { const { way, add } = useInstall(); return <button onClick={add}>{way ?? "no"}</button>; }
const word = () => screen.getByRole("button").textContent;
const offer = (outcome: "accepted" | "dismissed") => Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: vi.fn(async () => {}), userChoice: Promise.resolve({ outcome }) });
const settle = () => act(async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); });

describe("what this browser can do", () => {
  it("is Safari's Share menu on an iPhone or an iPad, and nothing in other browsers there", () => {
    expect(installWay(nav(IPHONE))).toBe("ios");
    expect(installWay(nav("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15"))).toBe("ios");   // an iPad says it's a Mac
    expect(installWay(nav("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15", { maxTouchPoints: 0 }))).toBeNull();
    expect(installWay(nav(IPHONE.replace("Version/18.6", "CriOS/142.0")))).toBeNull();
    expect(installWay(nav("Mozilla/5.0 (Linux; Android 16) Chrome/142.0 Mobile Safari/537.36"))).toBeNull();
  });
  it("is nothing more once it runs as an app", () => {
    expect(installWay(nav(IPHONE, { standalone: true }))).toBe("on");
  });
});

describe("the button", () => {
  beforeEach(() => { render(<Show />); });
  afterEach(() => { vi.restoreAllMocks(); });

  it("appears when the browser offers, asks once, and goes when the answer is no", async () => {
    expect(word()).toBe("no");
    const o = offer("dismissed");
    act(() => { window.dispatchEvent(o); });
    expect(o.defaultPrevented).toBe(true);                       // no banner of the browser's own
    expect(word()).toBe("ask");
    fireEvent.click(screen.getByRole("button"));
    await settle();
    expect(o.prompt).toHaveBeenCalledTimes(1);
    expect(word()).toBe("no");
  });

  it("says it's there once it is", async () => {
    act(() => { window.dispatchEvent(offer("accepted")); });
    fireEvent.click(screen.getByRole("button"));
    await settle();
    expect(word()).toBe("on");
  });
});

// The next round a therapist sets, and the attention map on the replay.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { NextRound, willMeet, type PlanForm } from "@/components/clinic/next-round";
import { Replay } from "@/components/purna/replay";
import type { Plan, SessionJson } from "@/lib/types";
import { PRESETS } from "../../Assets/Scripts/Core/PurnaTypes";
import demoJson from "../web/public/demo/sessions.json";

const demo = (demoJson as unknown as SessionJson[]).slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));

describe("the next round, set by a therapist", () => {
  vi.setConfig({ testTimeout: 30_000 });
  const plan: Plan = { preset: "easy", hintDelayS: 4, side: "L", cueMode: "both", adaptiveDelay: true, bellVolume: "normal", feedback: "replay", setAt: "2026-12-03T10:00:00.000Z" };
  /** The form, keeping what's saved the way the page does. */
  function Form({ sessions = demo, start = null as Plan | null, onSave, onClear = async () => {}, example = false }: { sessions?: SessionJson[]; start?: Plan | null; onSave: (f: PlanForm) => void; onClear?: () => Promise<void>; example?: boolean }) {
    const [now, setNow] = useState(start);
    return <NextRound sessions={sessions} plan={now} example={example} onSave={async (f) => { onSave(f); setNow({ ...f, setAt: plan.setAt }); }} onClear={async () => { await onClear(); setNow(null); }} />;
  }
  const meets = () => document.getElementById("will-meet")!.textContent!, f = () => within(document.getElementById("plan-form")!);
  const save = async (name: string, words: RegExp) => { fireEvent.click(f().getByRole("button", { name })); expect((await f().findByRole("status")).textContent).toMatch(words); };

  it("starts from Purna's own suggestion and says which of its rules gave it", () => {
    render(<Form onSave={vi.fn()} />);
    expect(document.getElementById("next-step")!.textContent).toMatch(/^Purna suggests: /);
    const rules = Array.from(document.querySelectorAll("#how-chosen li"));
    expect(rules).toHaveLength(5);
    expect(rules.filter((r) => r.textContent!.includes("(this time)"))).toHaveLength(1);
    expect(meets()).toMatch(/^What they’ll meet\. \d+ whole ones among \d+ broken ones\. /);
    expect(document.getElementById("plan-form")).toBeNull();
  });

  it("sends every choice, says in one line what the person will meet, and can be changed or cleared", async () => {
    const saved: PlanForm[] = [];
    render(<Form onSave={(x) => saved.push(x)} />);
    fireEvent.click(screen.getByRole("button", { name: "Choose it yourself" }));
    // Bell and beam comes from the newest sound check; the wait follows their pace unless the therapist says no.
    expect(f().getByText(/In the last sound check they placed 3 of 3 bells on the left and 3 of 3 on the right\. It suggests bell and beam\./)).toBeTruthy();
    fireEvent.click(f().getByRole("radio", { name: "Easy" }));
    fireEvent.click(f().getByRole("radio", { name: "4 s" }));
    expect(meets()).toBe("What they’ll meet. 8 whole ones among 8 broken ones. After 4 seconds with nothing found, a bell rings from the left and light comes from that end of the table; from then on the wait follows their own pace. It ends with their search drawn back on the table.");
    await save("Set the next round", /^Saved\. The next round will be Easy, bell and beam, hint after 4 s adapting to their pace, left side\.$/);
    expect(saved[0]).toEqual({ preset: "easy", hintDelayS: 4, side: "L", cueMode: "both", adaptiveDelay: true, bellVolume: "normal", feedback: "replay", check: false, follow: false, stands: false });
    expect(document.getElementById("next-step")!.textContent).toMatch(/^Set by you on 3 Dec: Easy, hint after 4 s/);

    fireEvent.click(f().getByRole("radio", { name: "Right" }));
    fireEvent.click(f().getByRole("radio", { name: "Loud" }));
    expect(meets()).toContain("a loud bell rings from the right");
    await save("Update the next round", /bell and beam \(loud bell\), hint after 4 s adapting to their pace, right side\.$/);
    expect(saved[1]).toMatchObject({ side: "R", bellVolume: "loud" });

    // Light alone, because a bell might mislead: the loudness goes away with the bell. And a wait that stays as set.
    fireEvent.click(f().getByRole("radio", { name: "Beam only" }));
    expect(f().queryByRole("radio", { name: "Loud" })).toBeNull();
    fireEvent.click(f().getByRole("checkbox", { name: /^Follow their pace/ }));
    expect(meets()).toContain("After 4 seconds with nothing found, light comes from the right end of the table. It ends");
    await save("Update the next round", /Easy, beam only, hint after 4 s, right side\.$/);
    expect(saved[2]).toMatchObject({ cueMode: "light", adaptiveDelay: false });

    // Challenge waits at least 10 s and starts with a warm-up. One plain line at the end instead of the search.
    fireEvent.click(f().getByRole("radio", { name: "Challenge" }));
    expect((f().getByRole("radio", { name: "4 s" }) as HTMLInputElement).disabled).toBe(true);
    fireEvent.click(f().getByRole("radio", { name: "One plain line" }));
    expect(meets()).toMatch(/^What they’ll meet\. 20 whole ones .+ It ends with one plain line about what they found\.$/);
    await save("Update the next round", /Challenge, beam only, hint after 10 s, right side, one plain line at the end\.$/);
    expect(saved[3]).toMatchObject({ preset: "challenge", hintDelayS: 10, feedback: "simple" });

    // Something to follow first: it says what happens, which way, and what may go wrong.
    fireEvent.click(f().getByRole("checkbox", { name: /^Start with something to follow/ }));
    expect(meets()).toMatch(/First, in a browser, about two and a half minutes of things that float to the right: one glows, they follow it and touch it\. Then 20 whole ones/);
    expect(f().getByRole("checkbox", { name: /^Start with something to follow/ }).closest("label")!.textContent).toContain("Following the wrong way may make neglect worse");
    await save("Update the next round", /something to follow first, then Challenge/);
    expect(saved[4]).toMatchObject({ follow: true, side: "R" });

    await save("Clear", /^Cleared\. Purna will suggest the next round itself\.$/);
    expect(document.getElementById("next-step")!.textContent).toMatch(/^Purna suggests: /);
  });

  it("can ask for a check, where only the side and the ending are left to choose", async () => {
    const saved: PlanForm[] = [];
    render(<Form onSave={(x) => saved.push(x)} />);
    fireEvent.click(screen.getByRole("button", { name: "Choose it yourself" }));
    fireEvent.click(f().getByRole("radio", { name: "A check" }));
    for (const legend of ["Level", "Hint given by", "Bell loudness", "Wait before a hint"]) expect(f().queryByRole("group", { name: legend }), legend).toBeNull();
    expect(meets()).toMatch(/20 whole ones among 20 broken ones, on one of four fixed tables taken in turn\. No bell, no light and no countdown\. They press Done/);
    expect(screen.getByRole("img", { name: "The table seen from above: 20 whole and 20 broken, with no hints." })).toBeTruthy();
    fireEvent.click(f().getByRole("radio", { name: "Right" }));
    await save("Set the next round", /a check, right side\.$/);
    expect(saved[0]).toMatchObject({ check: true, side: "R" });
    expect(document.getElementById("next-step")!.textContent).toBe("Set by you on 3 Dec: a check, right side.");
    fireEvent.click(f().getByRole("radio", { name: "Practice" }));
    expect(f().getByRole("group", { name: "Level" })).toBeTruthy();
  });

  it("opens on what's already set, and says why when it can't be saved", async () => {
    render(<NextRound sessions={demo} plan={{ preset: "hard", hintDelayS: 10, side: "R", setAt: plan.setAt }} example={false} onSave={async () => { throw new Error("This link has expired. Ask the family for a new one."); }} onClear={async () => {}} />);
    for (const name of ["Hard", "10 s", "Right", "Bell and beam", "Normal", "Their search"]) expect((f().getByRole("radio", { name }) as HTMLInputElement).checked, name).toBe(true);
    fireEvent.click(f().getByRole("button", { name: "Update the next round" }));
    expect((await f().findByRole("alert")).textContent).toBe("This link has expired. Ask the family for a new one.");
  });

  it("previews every level as that level really is", () => {
    for (const [preset, n] of [["easy", 8], ["standard", 12], ["hard", 16], ["dense", 20], ["challenge", 20]] as const) {
      expect(PRESETS[preset].near, preset).toBe(n);
      expect(willMeet({ preset, hintDelayS: 6, side: "L", cueMode: "sound", adaptiveDelay: false, bellVolume: "soft", feedback: "replay", check: false, follow: false, stands: false }), preset).toContain(`${n} whole ones among ${n} broken ones. After 6 seconds with nothing found, a soft bell rings from the left. `);
    }
  });
});

describe("attention map on the replay", () => {
  it("paints warm strips and says how much time was on the left", () => {
    const s = structuredClone(demo[0]);
    s.head.attention = [0.5, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const { container } = render(<Replay session={s} animate={false} />);
    expect(container.querySelectorAll(".attention rect")).toHaveLength(14);
    expect(container.querySelector("svg")!.getAttribute("aria-label")).toMatch(/100% of the time, the left half/);
  });

  it("draws nothing for older sessions without a map, or when switched off", () => {
    const s = structuredClone(demo[0]);
    delete s.head.attention;
    const { container, rerender } = render(<Replay session={s} animate={false} />);
    expect(container.querySelector(".attention")).toBeNull();
    rerender(<Replay session={demo[0]} animate={false} attention={false} />);
    expect(container.querySelector(".attention")).toBeNull();
  });
});

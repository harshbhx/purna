import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AttentionOverTime, leftShare } from "@/components/purna/attention-over-time";
import type { SessionJson } from "@/lib/types";
import demoJson from "../web/public/demo/sessions.json";

const demo = demoJson as unknown as SessionJson[];
const newestFirst = demo.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt));

describe("attention map over time", () => {
  it("adds up the left half of the strips", () => {
    expect(leftShare([0.1, 0.1, 0.1, 0.2, 0.2, 0.3])).toBe(30);
    expect(leftShare([])).toBe(0);
  });

  it("draws one row per session with a map, oldest first, with the left-half share in words", () => {
    render(<AttentionOverTime sessions={newestFirst} />);
    const table = document.getElementById("attention-over-time")!;
    const withMap = newestFirst.filter((s) => s.head.attention?.length);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(Math.min(12, withMap.length));
    const oldest = withMap[withMap.length - 1];
    expect(rows[0].textContent).toContain(`${leftShare(oldest.head.attention!)}%`);
    expect(table.querySelector("caption")!.textContent).toMatch(/Time on the left half went from \d+% to \d+%/);
  });

  it("speaks of the right half for right-side practice", () => {
    render(<AttentionOverTime sessions={newestFirst} side="R" />);
    expect(screen.getByRole("columnheader", { name: "Right half" })).toBeTruthy();
  });

  it("says so when no session has a map", () => {
    const none = newestFirst.map((s) => ({ ...s, head: { ...s.head, attention: undefined } }));
    render(<AttentionOverTime sessions={none} />);
    expect(screen.getByText(/older sessions didn’t record where the head pointed/)).toBeTruthy();
  });
});

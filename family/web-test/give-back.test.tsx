// Nothing that's pressed may leave the keyboard, or a screen reader, with nothing: not a dialog that closes, not a button that goes away.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SiteProvider } from "@/components/site/site";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { keepSettings, USUAL } from "@/lib/play-settings";
import { Play } from "@/pages/Play";

/** A dialog that's opened by a button it doesn't know, as most of ours are. `on`: where the page itself wants the focus next, as soon as the dialog has let go. */
function Page({ goes = false, on }: { goes?: boolean; on?: string }) {
  const [open, setOpen] = useState(false), [gone, setGone] = useState(false);
  return (
    <main id="main" tabIndex={-1}>
      {!gone && <button onClick={() => setOpen(true)}>Rename Nani</button>}
      <h1 id="who" tabIndex={-1}>Your people</h1>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Nani</DialogTitle><DialogDescription>What you call them</DialogDescription>
          <button onClick={() => { setGone(goes); setOpen(false); if (on) setTimeout(() => document.getElementById(on)!.focus(), 0); }}>Done</button>
        </DialogContent>
      </Dialog>
    </main>
  );
}
const through = async (x: Parameters<typeof Page>[0], how: () => void) => {
  render(<Page {...x} />);
  const opener = screen.getByRole("button", { name: "Rename Nani" });
  opener.focus();
  fireEvent.click(opener);
  await waitFor(() => expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true));
  how();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  return opener;
};
const done = () => fireEvent.click(screen.getByRole("button", { name: "Done" }));
afterEach(cleanup);

describe("a dialog that closes", () => {
  it("gives the focus back to what opened it, by Close, by Escape and by a button of its own", async () => {
    for (const how of [done, () => fireEvent.click(screen.getByRole("button", { name: "Close" })), () => fireEvent.keyDown(document.activeElement!, { key: "Escape" })]) {
      const opener = await through({}, how);
      await waitFor(() => expect(document.activeElement).toBe(opener));
      cleanup();
    }
  });
  it("gives it to the page when what opened it has gone, and leaves it where the page has put it", async () => {
    await through({ goes: true }, done);
    await waitFor(() => expect(document.activeElement?.id).toBe("main"));
    cleanup();
    await through({ goes: true, on: "who" }, done);
    await act(async () => { await new Promise((ok) => setTimeout(ok, 30)); });
    expect(document.activeElement?.id).toBe("who");
  });
});

describe("line halving, played with the keyboard", () => {
  beforeEach(() => { sessionStorage.clear(); localStorage.clear(); });
  it("has the keys on the table again after Skip to the table, and after the last mark is taken back", async () => {
    keepSettings({ ...USUAL, practice: false, bisect: true, view: "drawing" });
    render(<SiteProvider><Play /></SiteProvider>);
    await act(async () => { fireEvent.click(document.getElementById("play-start")!); });
    const table = document.getElementById("play-table")!, press = async (id: string) => { const b = document.getElementById(id)!; b.focus(); await act(async () => { fireEvent.click(b); }); };
    await waitFor(() => expect(table.dataset.phase).toBe("bisect"));
    await act(async () => { fireEvent.keyDown(table, { key: "ArrowRight" }); fireEvent.keyDown(table, { key: "Enter" }); });
    await press("bisect-undo");
    expect(document.getElementById("bisect-undo")).toBeNull();
    expect(document.activeElement).toBe(table);
    await press("bisect-skip");
    await waitFor(() => expect(table.dataset.phase).toBe("near"));
    expect(document.activeElement).toBe(table);
  });
});

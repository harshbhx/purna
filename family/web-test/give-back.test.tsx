// A dialog that closes never leaves the keyboard, or a screen reader, with nothing.
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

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

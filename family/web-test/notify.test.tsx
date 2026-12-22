// "Tell me when it's ready" on the Devices page.
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NotifyForm } from "@/components/site/notify-form";
import { SiteProvider } from "@/components/site/site";

const calls: { url: string; method: string; body: unknown }[] = [];
function answer(status: number, body: unknown = null) {
  calls.length = 0;
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    calls.push({ url, method: init.method!, body: JSON.parse(init.body as string) });
    return new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }));
}
afterEach(() => vi.unstubAllGlobals());
const show = () => render(<SiteProvider><NotifyForm /></SiteProvider>);
const type = (v: string) => fireEvent.change(screen.getByLabelText("Your email"), { target: { value: v } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("Tell me when it's ready", () => {
  it("offers every device we list, sends one address for one device, and says what happens next", async () => {
    answer(200, { ok: true });
    show();
    const group = screen.getByRole("group", { name: "Your device" });
    expect(within(group).getAllByRole("radio")).toHaveLength(4);
    fireEvent.click(within(group).getByRole("radio", { name: /^Snap SPECS/ }));
    type("ana@example.com");
    press("Tell me");
    const said = await screen.findByRole("status");
    expect(said.textContent).toBe("Done. We’ll write to you once, when Purna is ready for Snap SPECS.");
    expect(document.activeElement).toBe(said);
    expect(screen.getByText("ana@example.com")).toBeTruthy();       // so a typo is noticed
    expect(calls).toEqual([{ url: "/api/v1/notify", method: "POST", body: { email: "ana@example.com", device: "specs", lang: "en" } }]);
  });

  it("undoes a mistyped address, and keeps it filled in to add another device", async () => {
    answer(200, { ok: true });
    show();
    type("ana@exmaple.com");
    press("Tell me");
    await screen.findByRole("status");
    answer(204);
    press("Undo");
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Removed. We won’t write."));
    expect(calls[0]).toMatchObject({ method: "DELETE", body: { email: "ana@exmaple.com", device: "quest" } });
    press("Add another device");
    expect((screen.getByLabelText("Your email") as HTMLInputElement).value).toBe("ana@exmaple.com");
  });

  it("catches a bad address before sending, and says so in plain words when saving fails", async () => {
    answer(500, { error: { code: "server_error", message: "Something went wrong on our side." } });
    show();
    type("ana@");
    press("Tell me");
    expect(screen.getByRole("alert").textContent).toMatch(/should be like name@example\.com/);
    expect(screen.getByLabelText("Your email").getAttribute("aria-invalid")).toBe("true");
    expect(calls).toHaveLength(0);
    type("ana@example.com");
    press("Tell me");
    await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/didn’t save/));
    expect(screen.queryByRole("status")).toBeNull();
  });
});

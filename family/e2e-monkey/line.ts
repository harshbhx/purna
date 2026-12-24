// The wire between a robot's browser and the server. It can be cut, slow, or lose every answer after the question has arrived, which is
// what a phone in a lift or a hospital's wifi does. The browser's own "offline" switch doesn't reach a service worker; this does.
import { connect, createServer, type AddressInfo, type Server, type Socket } from "node:net";

export type How = "up" | "down" | "slow" | "swallows";

export class Line {
  how: How = "up";
  /** When it last changed, so that what a page says about it in the next moments isn't held against it. */
  changed = 0;
  private server!: Server;
  private all = new Set<Socket>();
  address = "";

  async open(port: number): Promise<this> {
    this.server = createServer((browser) => {
      if (this.how === "down") { browser.destroy(); return; }
      const site = connect(port, "localhost"), both = [browser, site];
      const end = () => { for (const s of both) { s.destroy(); this.all.delete(s); } };
      for (const s of both) { this.all.add(s); s.on("error", end); s.on("close", end); }
      const pass = (to: Socket) => (d: Buffer) => { if (this.how === "slow") setTimeout(() => { if (!to.destroyed) to.write(d); }, 1200); else if (!to.destroyed) to.write(d); };
      browser.on("data", pass(site));
      site.on("data", (d) => { if (this.how !== "swallows") pass(browser)(d); });
    });
    await new Promise<void>((ok) => this.server.listen(0, "localhost", ok));
    this.address = `http://localhost:${(this.server.address() as AddressInfo).port}`;
    return this;
  }
  /** Everything that was on its way is lost with a change, as it is when a phone goes from one network to another. */
  set(how: How): void {
    if (how === this.how) return;
    if (how === "down" || this.how === "swallows") this.cut();
    this.how = how;
    this.changed = Date.now();
  }
  private cut() { for (const s of this.all) s.destroy(); this.all.clear(); }
  async close(): Promise<void> { this.cut(); await new Promise<void>((ok) => this.server.close(() => ok())); }
}

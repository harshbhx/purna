// The one-line installers are served by this site as plain text, and /lens.zip is a short link to the GitHub release.
import { expect, test } from "@playwright/test";

test("/install.sh is the bash script, served as plain text", async ({ request }) => {
  const res = await request.get("/install.sh");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("text/plain");
  expect(res.headers()["cache-control"]).toContain("no-cache");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  expect((await res.text()).startsWith("#!")).toBe(true);
});

test("/install.ps1 is the PowerShell script, served as plain text with no BOM", async ({ request }) => {
  const res = await request.get("/install.ps1");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("text/plain");
  const bytes = await res.body();
  expect(bytes.subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf]))).toBe(false);
  expect(bytes.toString("utf8")).toContain("purna.byharsh.cv/install.ps1");
});

test("/lens.zip redirects to the GitHub release, and /install is still the page", async ({ request }) => {
  const zip = await request.get("/lens.zip", { maxRedirects: 0 });
  expect(zip.status()).toBe(302);
  expect(zip.headers()["location"]).toBe("https://github.com/harshbhx/purna/releases/download/lens/Purna-Lens.zip");
  const page = await request.get("/install");
  expect(page.status()).toBe(200);
  expect(page.headers()["content-type"]).toContain("text/html");
  expect(page.headers()["content-security-policy"]).toContain("script-src 'self'");
});

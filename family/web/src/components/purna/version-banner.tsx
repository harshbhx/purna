// Shown only on the archived v1 deployment: Purna as it was on 29 Nov 2026, before clinician feedback.
export function VersionBanner() {
  return (
    <div role="note" id="version-banner" className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-[13.5px] text-amber-950 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-50">
      This is <strong>Purna v1</strong>, kept as it was on 29 Nov 2026, before clinician feedback.{" "}
      <a className="font-medium underline underline-offset-2" href="https://purna.dualmindlab.tech">See the current version</a>
      {" · "}
      <a className="font-medium underline underline-offset-2" href="https://github.com/harshbhx/purna#-built-with-the-people-who-study-neglect">What changed and why</a>
    </div>
  );
}

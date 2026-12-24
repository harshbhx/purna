// What's pressed can go away: a link that's stopped, a list that's put aside, Pause that turns into Carry on. With the keyboard or a
// screen reader there's nothing there then, and the next Tab begins at the top of the page. So the focus is handed on to what comes next.

/** Nothing has the focus: what had it has gone. */
export const nowhere = (): boolean => !document.activeElement || document.activeElement === document.body;

/** Gives the focus to the first of these that takes it, an element or its id. Never away from where somebody is. */
export function handOn(...to: (Element | string | null | undefined)[]): void {
  for (const x of to) if (nowhere()) (typeof x === "string" ? document.getElementById(x) : (x as HTMLElement | null | undefined))?.focus({ preventScroll: true });
}

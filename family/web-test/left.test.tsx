// What's open closes when somebody presses or moves on to something else, and not when Safari puts the focus on the page
// because a link was pressed (web/src/lib/left.ts).
import { fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useRef } from "react";
import { expect, it, vi } from "vitest";
import { whenLeft } from "@/lib/left";

function Open({ onLeave }: { onLeave: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => whenLeft(box, onLeave), [onLeave]);
  return <main tabIndex={-1}><div ref={box}><input aria-label="Search" /><a href="/docs/safety">Safety</a></div><button>Elsewhere</button><p>Some words</p></main>;
}

it("closes on a press or a step outside it, and only then", () => {
  const left = vi.fn(), { unmount } = render(<Open onLeave={left} />), link = screen.getByRole("link"), main = screen.getByRole("main");
  link.focus();
  fireEvent.pointerDown(link);
  main.focus();                                          // Safari, when the link is pressed
  expect(left).not.toHaveBeenCalled();
  fireEvent.pointerDown(screen.getByText("Some words"));
  expect(left).toHaveBeenCalledTimes(1);
  screen.getByRole("button").focus();                    // the Tab key, past the last answer
  expect(left).toHaveBeenCalledTimes(2);
  fireEvent.pointerDown(main);                           // the empty part of the page is outside too
  expect(left).toHaveBeenCalledTimes(3);
  unmount();
  main.focus(); fireEvent.pointerDown(document.body);
  expect(left).toHaveBeenCalledTimes(3);
});

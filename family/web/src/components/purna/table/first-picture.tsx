// The table before a round, as a picture: on the screen at once, while the live table (table-view.tsx) is still loading. It's a
// photograph of that table (scripts/posters.mjs), so the live one fades in over it and nothing moves.
import type { Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

export function FirstPicture({ theme }: { theme: Theme }) {
  const at = (shape: string) => `/media/table/show-${theme}-${shape}.avif`;
  return (
    <picture>
      <source media="(max-aspect-ratio: 5/8)" srcSet={at("tall")} />
      <source media="(max-aspect-ratio: 1/1)" srcSet={at("mid")} />
      <img src={at("wide")} alt="" draggable={false} className="absolute inset-0 size-full object-cover select-none" />
    </picture>
  );
}

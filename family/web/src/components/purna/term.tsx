// An explained word on pages that find their own: <Term slug="hemianopia">hemianopia</Term>. The guides and help pages come
// with the meanings they need already inside, so they use components/reading/explained.tsx directly.
import type { ReactNode } from "react";
import { Explained } from "@/components/reading/explained";
import { termBySlug } from "@/data/glossary";

export function Term({ slug, children }: { slug: string; children: ReactNode }) {
  const t = termBySlug(slug);
  return t ? <Explained slug={t.slug} name={t.name} short={t.short}>{children}</Explained> : <>{children}</>;
}

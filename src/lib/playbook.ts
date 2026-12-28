import type { PlaybookChapter } from "@/types/database";
import { countLabel } from "./trading/format";

/** "12 slides, 3 examples". */
export function chapterSummary({
  sections,
}: Pick<PlaybookChapter, "sections">) {
  const slides = sections.reduce(
    (sum, section) => sum + section.slides.length,
    0,
  );
  const examples = sections.filter(
    (section) => section.kind === "example",
  ).length;
  return `${countLabel(slides, "slide")}, ${countLabel(examples, "example")}`;
}

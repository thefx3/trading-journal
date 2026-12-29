import type { PlaybookChapter, PlaybookSection } from "@/types/database";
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

/** Titles, displayable slides and position of each section in the chapter. */
export function listSections(sections: PlaybookSection[]) {
  const entries = [];
  let examples = 0;
  let firstIndex = 0;
  for (const section of sections) {
    if (section.kind === "example") examples += 1;
    const slides = section.slides.filter((slide) => slide.signed_url);
    entries.push({
      id: section.id,
      title:
        section.kind === "course"
          ? "Course"
          : section.title || `Example ${examples}`,
      slides,
      firstIndex,
    });
    firstIndex += slides.length;
  }
  return entries;
}

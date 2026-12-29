"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isUploadPath } from "@/lib/images/upload-rules";
import { createClient } from "@/lib/supabase/server";

export type PlaybookActionState =
  { error?: string; fieldErrors?: Record<string, string[]> } | undefined;

type SlideInput = { id: string; fileKey?: string };
type SectionInput = {
  id: string;
  kind: "course" | "example";
  title?: string;
  slides: SlideInput[];
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

/** The browser has already put the images in Storage: see `sendImages`. */
export async function savePlaybookChapter(
  _: PlaybookActionState,
  formData: FormData,
): Promise<PlaybookActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Please sign in again." };

  const submittedId = String(formData.get("chapterId") ?? "");
  const chapterId =
    submittedId ||
    String(formData.get("uploadFolder") ?? "") ||
    crypto.randomUUID();
  if (!UUID_PATTERN.test(chapterId)) return { error: "Invalid chapter." };
  const uploads = new Map(
    [...formData].filter(
      (entry): entry is [string, string] =>
        entry[0] === "cover" || entry[0].startsWith("slide-"),
    ),
  );
  const uploaded = [...uploads.values()];
  if (!uploaded.every((path) => isUploadPath(path, user.id, chapterId)))
    return { error: "The images could not be sent. Please save again." };

  const failure = await storeChapter(supabase, {
    userId: user.id,
    chapterId,
    isNew: !submittedId,
    formData,
    uploads,
  });
  if (failure) {
    if (uploaded.length)
      await supabase.storage.from("playbook-media").remove(uploaded);
    return failure;
  }
  revalidatePath("/playbook");
  revalidatePath(`/playbook/${chapterId}`);
  redirect(`/playbook/${chapterId}`);
}

/** Checks and saves a chapter, or says why it could not. */
async function storeChapter(
  supabase: ServerSupabaseClient,
  {
    userId,
    chapterId,
    isNew,
    formData,
    uploads,
  }: {
    userId: string;
    chapterId: string;
    isNew: boolean;
    formData: FormData;
    /** Paths of the new images, by form field. */
    uploads: Map<string, string>;
  },
): Promise<PlaybookActionState> {
  const title = String(formData.get("title") ?? "").trim();
  if (!title || title.length > 120)
    return {
      error: "Please add a chapter title of 120 characters or fewer.",
      fieldErrors: { title: ["A chapter title is required."] },
    };

  let sections: SectionInput[];
  try {
    sections = JSON.parse(String(formData.get("manifest") ?? "[]"));
  } catch {
    return { error: "The chapter structure is invalid." };
  }
  if (!Array.isArray(sections) || sections.length > 30)
    return { error: "A chapter can contain up to 30 sections." };
  if (sections.filter((section) => section.kind === "course").length !== 1)
    return { error: "A chapter must contain exactly one course section." };

  const identifiers = new Set<string>();
  let slideCount = 0;
  for (const section of sections) {
    if (
      !UUID_PATTERN.test(section.id) ||
      (section.kind !== "course" && section.kind !== "example") ||
      (section.title?.length ?? 0) > 120 ||
      !Array.isArray(section.slides)
    )
      return { error: "One of the chapter sections is invalid." };
    if (identifiers.has(section.id))
      return { error: "Duplicate section identifier." };
    identifiers.add(section.id);
    for (const slide of section.slides) {
      slideCount += 1;
      if (!UUID_PATTERN.test(slide.id) || identifiers.has(slide.id))
        return { error: "One of the slides is invalid." };
      identifiers.add(slide.id);
    }
  }
  if (slideCount > 200)
    return { error: "A chapter can contain up to 200 slides." };

  let existingCover: string | null = null;
  let position = 0;
  const existingSlides = new Map<string, string>();
  if (!isNew) {
    const { data: chapter, error: chapterError } = await supabase
      .from("playbook_chapters")
      .select("cover_path, position")
      .eq("id", chapterId)
      .maybeSingle();
    if (chapterError) return { error: chapterError.message };
    if (!chapter) return { error: "This chapter is no longer available." };
    existingCover = chapter.cover_path;
    position = chapter.position;
    const { data: sectionRows, error: sectionError } = await supabase
      .from("playbook_sections")
      .select("id")
      .eq("chapter_id", chapterId);
    if (sectionError) return { error: sectionError.message };
    const sectionIds = (sectionRows ?? []).map((section) => section.id);
    if (sectionIds.length) {
      const { data: slideRows, error: slideError } = await supabase
        .from("playbook_slides")
        .select("id, storage_path")
        .in("section_id", sectionIds);
      if (slideError) return { error: slideError.message };
      for (const slide of slideRows ?? [])
        existingSlides.set(slide.id, slide.storage_path);
    }
  } else {
    const { count } = await supabase
      .from("playbook_chapters")
      .select("id", { count: "exact", head: true });
    position = count ?? 0;
  }

  const uploadedSlides = new Map<string, string>();
  for (const slide of sections.flatMap((section) => section.slides)) {
    if (!slide.fileKey) {
      if (!existingSlides.has(slide.id))
        return { error: "A slide image is missing. Please add it again." };
      continue;
    }
    const path = uploads.get(slide.fileKey);
    if (!path)
      return { error: "A slide image is missing. Please add it again." };
    uploadedSlides.set(slide.id, path);
  }
  const coverPath =
    uploads.get("cover") ??
    (formData.get("removeCover") === "true" ? null : existingCover);

  let stalePaths: string[] = [];
  try {
    const slideRows = sections.flatMap((section) =>
      section.slides.map((slide, slidePosition) => ({
        id: slide.id,
        section_id: section.id,
        storage_path:
          uploadedSlides.get(slide.id) ?? existingSlides.get(slide.id),
        position: slidePosition,
      })),
    );
    if (slideRows.some((slide) => !slide.storage_path))
      throw new Error("A slide image is missing.");

    const { error: saveError } = await supabase.rpc("save_playbook_bundle", {
      p_chapter: {
        id: chapterId,
        user_id: userId,
        title,
        cover_path: coverPath,
        position,
      },
      p_sections: sections.map((section, sectionPosition) => ({
        id: section.id,
        kind: section.kind,
        title: section.kind === "course" ? null : section.title?.trim() || null,
        position: sectionPosition,
      })),
      p_slides: slideRows,
    });
    if (saveError) throw saveError;

    const retainedPaths = new Set([
      ...(coverPath ? [coverPath] : []),
      ...slideRows.flatMap((slide) =>
        slide.storage_path ? [slide.storage_path] : [],
      ),
    ]);
    stalePaths = [existingCover, ...existingSlides.values()].filter(
      (path): path is string => Boolean(path) && !retainedPaths.has(path!),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Save failed.";
    return {
      error: message.includes("save_playbook_bundle")
        ? "Apply migration 202612080001_playbook.sql to Supabase first."
        : message,
    };
  }
  // Out of the `try`: the chapter is saved, its new files must stay.
  if (stalePaths.length)
    await supabase.storage.from("playbook-media").remove(stalePaths);
}

export async function deletePlaybookChapter(formData: FormData) {
  const id = String(formData.get("chapterId") ?? "");
  if (!UUID_PATTERN.test(id)) return;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: chapter } = await supabase
    .from("playbook_chapters")
    .select("cover_path")
    .eq("id", id)
    .maybeSingle();
  const { data: sections } = await supabase
    .from("playbook_sections")
    .select("id")
    .eq("chapter_id", id);
  const sectionIds = (sections ?? []).map((section) => section.id);
  const { data: slides } = sectionIds.length
    ? await supabase
        .from("playbook_slides")
        .select("storage_path")
        .in("section_id", sectionIds)
    : { data: [] };

  const { error } = await supabase
    .from("playbook_chapters")
    .delete()
    .eq("id", id);
  if (error) throw new Error(error.message);

  const paths = [
    ...(chapter?.cover_path ? [chapter.cover_path] : []),
    ...(slides ?? []).map((slide) => slide.storage_path),
  ];
  if (paths.length)
    await supabase.storage.from("playbook-media").remove([...new Set(paths)]);
  revalidatePath("/playbook");
  redirect("/playbook");
}

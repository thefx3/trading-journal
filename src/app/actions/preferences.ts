"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  COLOR_PALETTES,
  THEMES,
  type ColorPalette,
  type Theme,
} from "@/lib/appearance";
import type { ImageContext, ImageType } from "@/types/database";

export type TimePreferenceValues = {
  timezone: string;
  timeFormat: "12h" | "24h";
  showSeconds: boolean;
};
export type PreferenceState = {
  status: "idle" | "success" | "error";
  message?: string;
  values?: TimePreferenceValues;
};

export type EditableImageContext = Pick<
  ImageContext,
  "id" | "name" | "legacy_type" | "position" | "archived"
>;
export type ImageContextState = {
  status: "idle" | "success" | "error";
  message?: string;
  values?: EditableImageContext[];
};

const contextPayloadSchema = z
  .array(
    z.object({
      id: z.string().uuid(),
      name: z.string().trim().min(1).max(40),
      position: z.number().int().min(0),
      archived: z.boolean(),
    }),
  )
  .min(1)
  .max(20)
  .superRefine((contexts, refinement) => {
    if (!contexts.some((context) => !context.archived))
      refinement.addIssue({
        code: "custom",
        message: "Keep at least one active context.",
      });
    const names = new Set<string>();
    for (const context of contexts) {
      const key = context.name.toLocaleLowerCase();
      if (names.has(key))
        refinement.addIssue({
          code: "custom",
          message: "Context names must be unique.",
        });
      names.add(key);
    }
  });

async function authenticatedProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return { supabase, user };
}

export async function saveTimePreferences(
  _: PreferenceState,
  formData: FormData,
): Promise<PreferenceState> {
  const timezone = String(formData.get("timezone") || "Europe/Paris");
  const timeFormat = formData.get("timeFormat") === "12h" ? "12h" : "24h";
  const showSeconds = formData.get("showSeconds") === "on";
  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone }).format();
    const { supabase, user } = await authenticatedProfile();
    const { error } = await supabase
      .from("profiles")
      .update({ timezone, time_format: timeFormat, show_seconds: showSeconds })
      .eq("id", user.id);
    if (error) throw error;
    revalidatePath("/journal");
    revalidatePath("/settings");
    return {
      status: "success",
      message: "Preferences saved",
      values: { timezone, timeFormat, showSeconds },
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Unable to save",
    };
  }
}

export async function updateAppearance(
  theme?: Theme,
  colorPalette?: ColorPalette,
) {
  if (!theme && !colorPalette) return { ok: false };
  if (theme && !THEMES.includes(theme)) return { ok: false };
  if (colorPalette && !COLOR_PALETTES.includes(colorPalette))
    return { ok: false };
  try {
    const { supabase, user } = await authenticatedProfile();
    const values = {
      ...(theme ? { theme } : {}),
      ...(colorPalette ? { color_palette: colorPalette } : {}),
    };
    const { error } = await supabase
      .from("profiles")
      .update(values)
      .eq("id", user.id);
    if (error) return { ok: false };
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function updateCompactProfile(enabled: boolean) {
  if (typeof enabled !== "boolean") return { ok: false };
  try {
    const { supabase, user } = await authenticatedProfile();
    const { error } = await supabase
      .from("profiles")
      .update({ compact_profile: enabled })
      .eq("id", user.id);
    if (error) return { ok: false };
    revalidatePath("/profile");
    revalidatePath("/settings");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function saveImageContexts(
  _: ImageContextState,
  formData: FormData,
): Promise<ImageContextState> {
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("contexts") || "[]"));
  } catch {
    return { status: "error", message: "Context data is invalid." };
  }
  const parsed = contextPayloadSchema.safeParse(raw);
  if (!parsed.success)
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Context data is invalid.",
    };

  try {
    const { supabase, user } = await authenticatedProfile();
    const { data: current, error: readError } = await supabase
      .from("image_contexts")
      .select("id, legacy_type");
    if (readError) throw readError;
    const legacyTypeById = new Map(
      (current ?? []).map((context) => [
        context.id,
        context.legacy_type as ImageType | null,
      ]),
    );
    const values: EditableImageContext[] = parsed.data.map(
      (context, position) => ({
        ...context,
        position,
        legacy_type: legacyTypeById.get(context.id) ?? null,
      }),
    );
    const { error } = await supabase.from("image_contexts").upsert(
      values.map((context) => ({
        ...context,
        user_id: user.id,
      })),
      { onConflict: "id" },
    );
    if (error) throw error;
    revalidatePath("/settings");
    revalidatePath("/trades");
    revalidatePath("/journal");
    return {
      status: "success",
      message: "Contexts saved.",
      values,
    };
  } catch (error) {
    return {
      status: "error",
      message: error instanceof Error ? error.message : "Unable to save.",
    };
  }
}

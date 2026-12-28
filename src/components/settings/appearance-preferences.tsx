"use client";

import type { ReactNode } from "react";
import { useTheme } from "@/components/theme/theme-provider";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { Row } from "@/components/ui/field";
import type { ColorPalette, Theme } from "@/lib/appearance";
import { cn } from "@/lib/utils";

const THEME_CHOICES: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];
const swatch = (color: string, label: string) => (
  <>
    <span aria-hidden className={cn("size-3 rounded-full", color)} />
    {label}
  </>
);
const PALETTE_CHOICES: { value: ColorPalette; label: ReactNode }[] = [
  { value: "blue", label: swatch("bg-[#2b5fd6]", "Blue") },
  { value: "sage", label: swatch("bg-[#39745f]", "Sage") },
  { value: "amber", label: swatch("bg-[#a05e1e]", "Amber") },
];

export function AppearancePreferences() {
  const { theme, palette, setTheme, setPalette, pending } = useTheme();
  return (
    <>
      <Row label="Theme" divided>
        <ChoiceGroup
          label="Theme"
          options={THEME_CHOICES}
          value={theme}
          onChange={setTheme}
          disabled={pending}
        />
      </Row>
      <Row label="Accent" divided>
        <ChoiceGroup
          label="Accent"
          options={PALETTE_CHOICES}
          value={palette}
          onChange={setPalette}
          disabled={pending}
        />
      </Row>
    </>
  );
}

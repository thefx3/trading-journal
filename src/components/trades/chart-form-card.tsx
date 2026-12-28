"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { ChartCanvas } from "@/components/charts/chart-canvas";
import { TextSelect } from "@/components/ui/text-select";
import { timeframeLabel } from "@/lib/trading/charts";
import { isKnownTimeframe, TIMEFRAMES } from "@/lib/trading/config";
import { cn } from "@/lib/utils";
import type { ImageContext } from "@/types/database";

export type CapturePreset = "standard" | "wide";

/** A chart being edited in the trade form, already saved or not. */
export function ChartFormCard({
  name,
  image,
  contextId,
  contexts,
  timeframe,
  entry,
  disabled,
  onContextChange,
  onTimeframeChange,
  onPresetChange,
  onAdjust,
  onRemove,
}: {
  /** Accessible name: "chart 2", "existing chart 1". */
  name: string;
  image: {
    signed_url: string;
    is_composed: boolean;
    capture_preset: CapturePreset;
  };
  contextId: string;
  contexts: ImageContext[];
  timeframe: string;
  entry: boolean;
  disabled: boolean;
  onContextChange: (contextId: string) => void;
  onTimeframeChange: (timeframe: string) => void;
  /** Missing once the chart is framed. */
  onPresetChange?: (preset: CapturePreset) => void;
  onAdjust: () => void;
  onRemove?: () => void;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col rounded-card border border-border px-4 pb-4 pt-1.5",
        // The order is visual only, so that changing a timeframe never moves
        // the focused field in the document.
        entry && "order-first sm:col-span-full",
      )}
    >
      <div className="flex min-w-0 items-center gap-x-4 text-sm">
        <TextSelect
          aria-label={`Timeframe for ${name}`}
          value={isKnownTimeframe(timeframe) ? timeframe : ""}
          disabled={disabled}
          onChange={(event) => onTimeframeChange(event.target.value)}
          className="shrink-0"
        >
          {isKnownTimeframe(timeframe) ? null : (
            <option value="" disabled>
              Timeframe
            </option>
          )}
          {TIMEFRAMES.map((value) => (
            <option key={value} value={value}>
              {timeframeLabel(value)}
            </option>
          ))}
        </TextSelect>
        <TextSelect
          aria-label={`Context for ${name}`}
          value={contextId}
          disabled={disabled}
          onChange={(event) => onContextChange(event.target.value)}
          className="text-muted"
        >
          {contexts.map((context) => (
            <option key={context.id} value={context.id}>
              {context.name}
              {context.archived ? " (Archived)" : ""}
            </option>
          ))}
        </TextSelect>
        <span className="-mr-2 ml-auto flex shrink-0 text-muted">
          <button
            type="button"
            aria-label={`Adjust ${name}`}
            title="Adjust the frame"
            disabled={disabled}
            onClick={onAdjust}
            className="icon-button"
          >
            <SlidersHorizontal aria-hidden className="size-4" />
          </button>
          {onRemove ? (
            <button
              type="button"
              aria-label={`Remove ${name}`}
              title="Remove"
              disabled={disabled}
              onClick={onRemove}
              className="icon-button"
            >
              <X aria-hidden className="size-4" />
            </button>
          ) : null}
        </span>
      </div>
      <ChartCanvas
        image={image}
        alt={name}
        className={cn(
          "mt-1",
          entry ? "h-[clamp(260px,calc(100dvh-460px),520px)]" : "h-44",
        )}
      />
      {onPresetChange ? (
        <div className="mt-2 flex items-center justify-between gap-3 text-sm text-muted">
          <TextSelect
            aria-label={`Preset for ${name}`}
            value={image.capture_preset}
            disabled={disabled}
            onChange={(event) =>
              onPresetChange(event.target.value as CapturePreset)
            }
          >
            <option value="standard">Standard 4:3</option>
            <option value="wide">Wide 16:9</option>
          </TextSelect>
          <button
            type="button"
            disabled={disabled}
            onClick={onAdjust}
            className="h-11 font-medium text-primary disabled:opacity-50"
          >
            Frame it
          </button>
        </div>
      ) : null}
    </div>
  );
}

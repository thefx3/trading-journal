"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { saveTrade, type TradeActionState } from "@/app/actions/trades";
import { forgetChart } from "@/components/charts/chart-canvas";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { Row } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/message";
import { TextSelect } from "@/components/ui/text-select";
import { mainChart } from "@/lib/trading/charts";
import {
  JOURNAL_MODES,
  MAX_CHARTS,
  SESSION_LABELS,
} from "@/lib/trading/config";
import { countLabel } from "@/lib/trading/format";
import { cn } from "@/lib/utils";
import {
  extractCapturedChart,
  optimizeTradeChart,
} from "@/lib/images/optimize-trade-chart";
import {
  cropTradeChart,
  recomposeTradeChart,
} from "@/lib/images/compose-trade-chart";
import { sendImages } from "@/lib/images/send-images";
import type {
  Direction,
  ExecutionError,
  ExecutionQuality,
  ImageContext,
  ImageType,
  Instrument,
  JournalMode,
  EditableTrade,
  SetupValidity,
} from "@/types/database";
import { type CapturePreset, ChartFormCard } from "./chart-form-card";
import {
  DEFAULT_CROP,
  ImageCropEditor,
  type CropState,
} from "./image-crop-editor";

type Chart = {
  file: File;
  sourceFile: File;
  sourceUrl: string;
  url: string;
  contextId: string;
  timeframe: string;
  capturePreset: CapturePreset;
  cropApplied: boolean;
  compositionCrop?: CropState;
};
type ExistingCrop = CropState & {
  id: string;
  url: string;
  contextId: string;
  timeframe: string;
  instrumentSymbol: string;
  capturePreset: CapturePreset;
  isComposed: boolean;
  replacementFile?: File;
  sourceFile?: File;
  sourceUrl?: string;
  compositionCrop?: CropState;
};
const MAX_CHART_SIZE = 10 * 1024 * 1024;
const CHART_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const EXECUTION_ERRORS: readonly [ExecutionError, string][] = [
  ["hesitation", "Hesitation"],
  ["chase", "Chase"],
  ["oversize", "Oversize"],
  ["early_entry", "Early entry"],
  ["late_entry", "Late entry"],
  ["extra_trade", "Extra trade"],
  ["other", "Other"],
];
const MODE_CHOICES = (["live", "study", "practice"] as const).map((value) => ({
  value,
  label: JOURNAL_MODES[value].label,
}));
const DIRECTIONS = [
  { value: "long", label: "Long" },
  { value: "short", label: "Short" },
] as const;
const VALIDITIES = [
  { value: "valid", label: "Valid" },
  { value: "invalid", label: "Invalid" },
] as const;
const EXECUTIONS = [
  { value: "good", label: "Good" },
  { value: "bad", label: "Bad" },
] as const;

export function TradeForm({
  instruments,
  imageContexts,
  timezone,
  trade,
}: {
  instruments: Instrument[];
  imageContexts: ImageContext[];
  timezone: string;
  trade?: EditableTrade;
}) {
  const [state, action, pending] = useActionState(
    async (previous: TradeActionState, data: FormData) => {
      const sent = await sendImages("trade-charts", trade?.id ?? null, data);
      return "error" in sent ? sent : saveTrade(previous, sent.form);
    },
    undefined,
  );
  const fileInput = useRef<HTMLInputElement>(null);
  const now = new Date();
  const contextById = useMemo(
    () => new Map(imageContexts.map((context) => [context.id, context])),
    [imageContexts],
  );
  const activeImageContexts = useMemo(
    () => imageContexts.filter((context) => !context.archived),
    [imageContexts],
  );
  const defaultContextId =
    activeImageContexts.find((context) => context.legacy_type === "setup")
      ?.id ??
    activeImageContexts[0]?.id ??
    imageContexts[0]?.id ??
    "";
  const legacyTypeFor = (contextId: string): ImageType =>
    contextById.get(contextId)?.legacy_type ?? "other";
  const zonedNow = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  const [mode, setMode] = useState<JournalMode>(trade?.journal_mode ?? "live");
  const [instrument, setInstrument] = useState(
    trade?.instrument.symbol ?? instruments[0]?.symbol ?? "NQ",
  );
  const [date, setDate] = useState(
    trade?.trade_date ?? `${zonedNow.year}-${zonedNow.month}-${zonedNow.day}`,
  );
  const [direction, setDirection] = useState<Direction>(
    trade?.direction ?? "long",
  );
  const [realized, setRealized] = useState<number>(trade?.realized_r ?? 2);
  const [setupValidity, setSetupValidity] = useState<SetupValidity>(
    trade?.setup_validity ?? "valid",
  );
  const [executionQuality, setExecutionQuality] = useState<ExecutionQuality>(
    trade?.execution_quality ?? "good",
  );
  const [executionError, setExecutionError] = useState<ExecutionError | null>(
    trade?.execution_error ?? null,
  );
  const [session, setSession] = useState(trade?.session ?? "new_york_am");
  const [charts, setChartsState] = useState<Chart[]>([]);
  const [optimizing, setOptimizing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [existingCrops, setExistingCrops] = useState<ExistingCrop[]>(() =>
    (trade?.images ?? [])
      .filter((image) => image.signed_url)
      .map((image) => ({
        id: image.id,
        url: image.signed_url!,
        contextId:
          image.context_id ??
          imageContexts.find(
            (context) => context.legacy_type === image.image_type,
          )?.id ??
          defaultContextId,
        timeframe: image.timeframe,
        instrumentSymbol:
          image.instrument_symbol ?? trade?.instrument.symbol ?? instrument,
        capturePreset: image.capture_preset ?? "standard",
        isComposed: image.is_composed,
        cropX: Number(image.crop_x ?? 0),
        cropY: Number(image.crop_y ?? 0),
        cropWidth: Number(image.crop_width ?? 100),
        cropHeight: Number(image.crop_height ?? 100),
        cropZoom: Number(image.crop_zoom ?? 1),
        cropRotation: Number(image.crop_rotation ?? 0),
        aspectRatio: "4:3",
        trimLeft: 0,
        trimRight: 0,
        trimTop: 0,
        trimBottom: 0,
      })),
  );
  /** Saved charts to delete, only once the trade is saved. */
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [cropTarget, setCropTarget] = useState<{
    kind: "new" | "existing";
    index: number;
  } | null>(null);
  const objectUrls = useRef(new Set<string>());
  const selectedInstrument = instruments.find(
    (item) => item.symbol === instrument,
  );

  function createChartUrl(file: Blob) {
    const url = URL.createObjectURL(file);
    objectUrls.current.add(url);
    return url;
  }

  function revokeChartUrl(url: string) {
    URL.revokeObjectURL(url);
    objectUrls.current.delete(url);
  }

  useEffect(
    () => () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current.clear();
    },
    [],
  );

  /** The input holds what is submitted: a file choice replaces its content. */
  function syncFileInput(next: Chart[]) {
    const transfer = new DataTransfer();
    next.forEach((chart) => transfer.items.add(chart.file));
    if (fileInput.current) fileInput.current.files = transfer.files;
  }

  function setCharts(next: Chart[]) {
    setChartsState(next);
    syncFileInput(next);
    setUploadError(null);
  }

  async function loadExistingSource(chart: ExistingCrop) {
    if (chart.sourceFile) return chart.sourceFile;
    const response = await fetch(chart.url);
    if (!response.ok) throw new Error("Existing chart could not be loaded");
    const captured = new File([await response.blob()], `${chart.id}.webp`, {
      type: "image/webp",
    });
    return chart.isComposed
      ? extractCapturedChart(captured, chart.capturePreset)
      : captured;
  }

  async function addFiles(files: FileList | null) {
    if (!files) return;
    if (optimizing) {
      syncFileInput(charts);
      return;
    }
    const available = Math.max(
      0,
      MAX_CHARTS -
        ((trade?.images.length ?? 0) - removedIds.length) -
        charts.length,
    );
    const selected = Array.from(files);
    if (!selected.length) return;
    if (selected.length > available) {
      setUploadError(
        `Only ${available} chart slot${available === 1 ? " is" : "s are"} available. Remove charts or select fewer files.`,
      );
      syncFileInput(charts);
      return;
    }
    if (
      selected.some(
        (file) => !CHART_TYPES.has(file.type) || file.size > MAX_CHART_SIZE,
      )
    ) {
      setUploadError(
        "Charts must be PNG, JPEG or WebP and no larger than 10 MB.",
      );
      syncFileInput(charts);
      return;
    }
    setOptimizing(true);
    setUploadError(null);
    syncFileInput(charts);
    try {
      const additions: Chart[] = [];
      for (const source of selected) {
        const file = await optimizeTradeChart(source);
        additions.push({
          file,
          sourceFile: source,
          sourceUrl: createChartUrl(source),
          url: createChartUrl(file),
          contextId: defaultContextId,
          timeframe: "5min",
          capturePreset: "standard",
          cropApplied: false,
        });
      }
      setCharts([...charts, ...additions]);
    } catch {
      setUploadError(
        "This chart could not be optimized. Please try another PNG, JPEG or WebP file.",
      );
    } finally {
      setOptimizing(false);
    }
  }

  function removeChart(index: number) {
    revokeChartUrl(charts[index].url);
    revokeChartUrl(charts[index].sourceUrl);
    setCharts(charts.filter((_, itemIndex) => itemIndex !== index));
  }

  function removeExistingChart(index: number) {
    const { id, sourceUrl } = existingCrops[index];
    if (sourceUrl) revokeChartUrl(sourceUrl);
    setExistingCrops(existingCrops.filter((chart) => chart.id !== id));
    setRemovedIds([...removedIds, id]);
    setUploadError(null);
  }

  function changeExecutionQuality(next: ExecutionQuality) {
    setExecutionQuality(next);
    if (next === "good") setExecutionError(null);
  }
  function changeSetupValidity(next: SetupValidity) {
    setSetupValidity(next);
    if (next === "invalid") {
      setExecutionQuality("bad");
    }
  }
  function contextsFor(currentId: string) {
    return imageContexts.filter(
      (context) => !context.archived || context.id === currentId,
    );
  }

  async function openExistingCrop(index: number) {
    const target = existingCrops[index];
    if (!target) return;
    if (target.sourceFile && target.sourceUrl) {
      setCropTarget({ kind: "existing", index });
      return;
    }
    setOptimizing(true);
    setUploadError(null);
    try {
      const sourceFile = await loadExistingSource(target);
      const sourceUrl = createChartUrl(sourceFile);
      setExistingCrops(
        existingCrops.map((chart, chartIndex) =>
          chartIndex === index ? { ...chart, sourceFile, sourceUrl } : chart,
        ),
      );
      setCropTarget({ kind: "existing", index });
    } catch {
      setUploadError("This chart could not be prepared for reframing.");
    } finally {
      setOptimizing(false);
    }
  }

  function changeInstrument(nextInstrument: string) {
    if (nextInstrument === instrument) return;
    setInstrument(nextInstrument);
    setExistingCrops(
      existingCrops.map((chart) => ({
        ...chart,
        instrumentSymbol: nextInstrument,
      })),
    );
  }
  function updateChart(index: number, changes: Partial<Chart>) {
    setCharts(
      charts.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...changes } : item,
      ),
    );
  }
  function updateExistingChart(index: number, changes: Partial<ExistingCrop>) {
    setExistingCrops(
      existingCrops.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...changes } : item,
      ),
    );
  }
  const orderable = (key: string, contextId: string, timeframe: string) => ({
    key,
    timeframe,
    image_type: legacyTypeFor(contextId),
  });
  const entryKey = mainChart([
    ...existingCrops.map((chart) =>
      orderable(chart.id, chart.contextId, chart.timeframe),
    ),
    ...charts.map((chart) =>
      orderable(chart.sourceUrl, chart.contextId, chart.timeframe),
    ),
  ])?.key;
  const chartCount = existingCrops.length + charts.length;
  const cropItem =
    cropTarget?.kind === "new"
      ? charts[cropTarget.index]
        ? {
            src: charts[cropTarget.index].sourceUrl,
            crop: charts[cropTarget.index].compositionCrop ?? DEFAULT_CROP,
            preset: charts[cropTarget.index].capturePreset,
          }
        : null
      : cropTarget
        ? existingCrops[cropTarget.index]
          ? {
              src:
                existingCrops[cropTarget.index].sourceUrl ??
                existingCrops[cropTarget.index].url,
              crop:
                existingCrops[cropTarget.index].compositionCrop ??
                existingCrops[cropTarget.index],
              preset: existingCrops[cropTarget.index].capturePreset,
            }
          : null
        : null;
  async function applyCrop(crop: CropState) {
    if (!cropTarget) return;
    if (cropTarget.kind === "new") {
      const target = charts[cropTarget.index];
      if (!target) return;
      setOptimizing(true);
      try {
        const file = await cropTradeChart(
          target.sourceFile,
          crop,
          target.capturePreset,
        );
        revokeChartUrl(target.url);
        const next = charts.map((item, index) =>
          index === cropTarget.index
            ? {
                ...item,
                file,
                url: createChartUrl(file),
                compositionCrop: crop,
                cropApplied: true,
              }
            : item,
        );
        setCharts(next);
        const nextUncropped = next.findIndex(
          (item, index) => index > cropTarget.index && !item.cropApplied,
        );
        setCropTarget(
          nextUncropped >= 0 ? { kind: "new", index: nextUncropped } : null,
        );
      } catch {
        setUploadError("This chart could not be composed. Please try again.");
      } finally {
        setOptimizing(false);
      }
    } else {
      const target = existingCrops[cropTarget.index];
      if (!target) return;
      setOptimizing(true);
      try {
        const sourceFile = await loadExistingSource(target);
        const composed = await (
          target.isComposed ? recomposeTradeChart : cropTradeChart
        )(sourceFile, crop, target.capturePreset);
        const replacementFile = new File([composed], `${target.id}.webp`, {
          type: "image/webp",
          lastModified: composed.lastModified,
        });
        // Saving puts the new file at the same address.
        forgetChart(target.url);
        revokeChartUrl(target.url);
        setExistingCrops(
          existingCrops.map((item, index) =>
            index === cropTarget.index
              ? {
                  ...item,
                  replacementFile,
                  sourceFile,
                  url: createChartUrl(replacementFile),
                  compositionCrop: crop,
                  ...DEFAULT_CROP,
                }
              : item,
          ),
        );
        setCropTarget(null);
      } catch {
        setUploadError(
          "This existing chart could not be recomposed. Please try again.",
        );
      } finally {
        setOptimizing(false);
      }
    }
  }

  return (
    <>
      <form
        id="trade-form"
        data-mode={mode}
        noValidate
        onSubmit={(event) => {
          // Not an `action`: React would reset the form after a refused save.
          event.preventDefault();
          if (!navigator.onLine) {
            setUploadError(
              "You are offline. Keep this page open and save once you are connected.",
            );
          } else if (charts.some((chart) => !chart.cropApplied)) {
            setUploadError("Frame every manual chart before saving the trade.");
          } else {
            setUploadError(null);
            const data = new FormData(event.currentTarget);
            for (const { id, replacementFile } of existingCrops)
              if (replacementFile)
                data.set(`replacement-${id}`, replacementFile);
            startTransition(() => action(data));
          }
        }}
        className="grid items-start gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_400px]"
      >
        <input type="hidden" name="tradeId" value={trade?.id ?? ""} />
        <input type="hidden" name="journalMode" value={mode} />
        <input
          type="hidden"
          name="instrumentId"
          value={selectedInstrument?.id ?? ""}
        />
        <input type="hidden" name="instrumentSymbol" value={instrument} />
        <input type="hidden" name="timezone" value={timezone} />
        <input type="hidden" name="direction" value={direction} />
        <input type="hidden" name="setupValidity" value={setupValidity} />
        <input type="hidden" name="executionQuality" value={executionQuality} />
        <input
          type="hidden"
          name="executionError"
          value={executionError ?? ""}
        />
        <input
          type="hidden"
          name="imageMeta"
          value={JSON.stringify(
            charts.map(({ contextId, timeframe, capturePreset }) => ({
              contextId,
              imageType: legacyTypeFor(contextId),
              timeframe,
              instrumentSymbol: instrument,
              capturePreset,
              isComposed: false,
            })),
          )}
        />
        <input
          type="hidden"
          name="existingImageMeta"
          value={JSON.stringify(
            existingCrops.map(
              ({
                id,
                contextId,
                timeframe,
                instrumentSymbol,
                cropX,
                cropY,
                cropWidth,
                cropHeight,
                cropZoom,
                cropRotation,
                aspectRatio,
              }) => ({
                id,
                contextId,
                imageType: legacyTypeFor(contextId),
                timeframe,
                instrumentSymbol,
                cropX,
                cropY,
                cropWidth,
                cropHeight,
                cropZoom,
                cropRotation,
                aspectRatio,
              }),
            ),
          )}
        />
        <input
          type="hidden"
          name="removedImageIds"
          value={JSON.stringify(removedIds)}
        />
        <section
          aria-label="Charts"
          className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3"
        >
          {existingCrops.map((chart, index) => (
            <ChartFormCard
              key={chart.id}
              name={`existing chart ${index + 1}`}
              image={{
                signed_url: chart.url,
                is_composed: chart.isComposed,
                capture_preset: chart.capturePreset,
              }}
              contextId={chart.contextId}
              contexts={contextsFor(chart.contextId)}
              timeframe={chart.timeframe}
              entry={chart.id === entryKey}
              disabled={optimizing}
              onContextChange={(contextId) =>
                updateExistingChart(index, { contextId })
              }
              onTimeframeChange={(timeframe) =>
                updateExistingChart(index, { timeframe })
              }
              onAdjust={() => void openExistingCrop(index)}
              onRemove={() => removeExistingChart(index)}
            />
          ))}
          {charts.map((chart, index) => (
            <ChartFormCard
              key={chart.sourceUrl}
              name={`chart ${index + 1}`}
              image={{
                signed_url: chart.url,
                is_composed: false,
                capture_preset: chart.capturePreset,
              }}
              contextId={chart.contextId}
              contexts={contextsFor(chart.contextId)}
              timeframe={chart.timeframe}
              entry={chart.sourceUrl === entryKey}
              disabled={optimizing}
              onContextChange={(contextId) => updateChart(index, { contextId })}
              onTimeframeChange={(timeframe) =>
                updateChart(index, { timeframe })
              }
              onPresetChange={
                chart.cropApplied
                  ? undefined
                  : (capturePreset) => updateChart(index, { capturePreset })
              }
              onAdjust={() => setCropTarget({ kind: "new", index })}
              onRemove={() => removeChart(index)}
            />
          ))}
          {/* Always rendered: this input carries the new files on submit. */}
          <label
            className={cn(
              "drop-zone relative px-4",
              chartCount ? "min-h-44" : "col-span-full min-h-72",
              chartCount >= MAX_CHARTS && "sr-only",
            )}
          >
            <span className="font-medium">
              {chartCount ? "Add charts" : "Upload charts"}
            </span>
            <span className="text-sm text-muted">
              PNG, JPEG or WebP, 10 MB each,{" "}
              {countLabel(Math.max(0, MAX_CHARTS - chartCount), "slot")} left
            </span>
            <input
              ref={fileInput}
              className="sr-only"
              type="file"
              name="charts"
              accept="image/png,image/jpeg,image/webp"
              multiple
              tabIndex={chartCount >= MAX_CHARTS ? -1 : undefined}
              onChange={(event) => addFiles(event.target.files)}
            />
          </label>
        </section>
        <section aria-label="Trade">
          <Row label="Mode" divided>
            <ChoiceGroup
              label="Mode"
              options={MODE_CHOICES}
              value={mode}
              onChange={setMode}
            />
          </Row>
          <Row label="Instrument" divided>
            <TextSelect
              aria-label="Instrument"
              value={instrument}
              disabled={optimizing}
              onChange={(event) => changeInstrument(event.target.value)}
            >
              {instruments.map((item) => (
                <option key={item.id} value={item.symbol}>
                  {item.symbol}
                </option>
              ))}
            </TextSelect>
          </Row>
          <Row label="Market date" divided>
            <input
              aria-label="Market date"
              name="tradeDate"
              type="date"
              max={`${zonedNow.year}-${zonedNow.month}-${zonedNow.day}`}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              disabled={optimizing}
              required
              className="h-11 bg-transparent font-medium"
            />
          </Row>
          <Row label="Session" divided>
            <TextSelect
              aria-label="Session"
              name="session"
              value={session}
              onChange={(event) =>
                setSession(event.target.value as typeof session)
              }
            >
              {Object.entries(SESSION_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </TextSelect>
          </Row>
          <Row label="Direction" divided>
            <ChoiceGroup
              label="Direction"
              options={DIRECTIONS}
              value={direction}
              onChange={setDirection}
            />
          </Row>
          <Row label="Validity" divided>
            <ChoiceGroup
              label="Validity"
              options={VALIDITIES}
              value={setupValidity}
              onChange={changeSetupValidity}
            />
          </Row>
          <Row label="Execution" divided>
            <ChoiceGroup
              label="Execution"
              options={EXECUTIONS}
              value={executionQuality}
              onChange={changeExecutionQuality}
            />
          </Row>
          {executionQuality === "bad" ? (
            <Row label="Main error" divided>
              <TextSelect
                aria-label="Main execution error"
                value={executionError ?? ""}
                onChange={(event) =>
                  setExecutionError(event.target.value as ExecutionError)
                }
                required
                className={executionError ? undefined : "text-primary"}
              >
                <option value="" disabled>
                  Choose a reason
                </option>
                {EXECUTION_ERRORS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </TextSelect>
            </Row>
          ) : null}
          <Row label="Realized R" divided>
            <input
              aria-label="Realized R"
              name="realizedR"
              type="number"
              step="0.1"
              value={realized}
              onChange={(event) => setRealized(Number(event.target.value))}
              required
              className={cn(
                "no-spinner h-14 w-28 bg-transparent text-right text-[26px] font-medium tracking-[-0.02em]",
                realized > 0 && "text-positive",
                realized < 0 && "text-negative",
              )}
            />
          </Row>
          <textarea
            id="notes"
            aria-label="Notes"
            name="notes"
            defaultValue={trade?.notes ?? ""}
            placeholder={
              mode === "study"
                ? "What did the historical price action teach you?"
                : "Write a note"
            }
            className="mt-4 block min-h-28 w-full scroll-mt-28 resize-y bg-transparent text-base leading-relaxed outline-none [field-sizing:content] placeholder:text-muted"
          />
          {state?.error || uploadError ? (
            <FormMessage tone="error" className="mt-4">
              {uploadError ?? state?.error}
            </FormMessage>
          ) : null}
          <Button
            type="submit"
            variant="primary"
            disabled={pending || optimizing}
            className="mt-5 w-full"
          >
            {optimizing
              ? "Optimizing charts…"
              : pending
                ? "Saving…"
                : trade
                  ? "Save changes"
                  : `Save ${mode} trade`}
          </Button>
        </section>
      </form>
      {cropItem ? (
        <ImageCropEditor
          src={cropItem.src}
          preset={cropItem.preset}
          initial={cropItem.crop}
          onApply={applyCrop}
          onCancel={() => setCropTarget(null)}
        />
      ) : null}
    </>
  );
}

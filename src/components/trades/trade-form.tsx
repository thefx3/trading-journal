"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { ClipboardPaste, ImagePlus, SlidersHorizontal, X } from "lucide-react";
import { saveTrade } from "@/app/actions/trades";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { JournalModeSelector } from "./journal-mode";
import { SESSION_LABELS, TIMEFRAMES } from "@/lib/trading/config";
import { cn } from "@/lib/utils";
import {
  extractCapturedChart,
  optimizeTradeChart,
} from "@/lib/images/optimize-trade-chart";
import {
  readTradingJournalMetadata,
  type TradingJournalImageMetadata,
} from "@/lib/images/trading-journal-metadata";
import {
  composeTradeChart,
  overwriteTradeChartDate,
} from "@/lib/images/compose-trade-chart";
import type {
  Direction,
  ExecutionError,
  ExecutionQuality,
  ImageContext,
  ImageType,
  Instrument,
  JournalMode,
  Trade,
  SetupValidity,
} from "@/types/database";
import {
  DEFAULT_CROP,
  ImageCropEditor,
  type CropState,
} from "./image-crop-editor";
import { TradeChartImage } from "./trade-chart-image";

type Chart = {
  file: File;
  sourceFile: File;
  url: string;
  contextId: string;
  timeframe: string;
  instrumentSymbol: string;
  capturePreset: "standard" | "wide";
  isComposed: boolean;
  crop: CropState;
  cropApplied: boolean;
  compositionCrop?: CropState;
  originalSize: number;
  optimized: boolean;
};
type ExistingCrop = CropState & {
  id: string;
  url: string;
  storagePath: string;
  contextId: string;
  timeframe: string;
  instrumentSymbol: string;
  capturePreset: "standard" | "wide";
  replacementFile?: File;
  sourceFile?: File;
  sourceUrl?: string;
  compositionCrop?: CropState;
};
const MAX_CHARTS = 6;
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
const TRADING_EXTENSION_ID =
  process.env.NEXT_PUBLIC_TRADING_EXTENSION_ID ??
  "khadmipclapgpdhbaaaehgolcoabopji";
type ExtensionSessionResponse = {
  schemaVersion?: number;
  error?: string;
  expectedCount?: number;
  tradeDate?: string;
  screenshots?: ({ name: string; type: string; dataUrl: string } & Partial<
    Pick<
      TradingJournalImageMetadata,
      "symbol" | "timeframe" | "preset" | "capturedAt"
    >
  >)[];
};

function requestCopiedSession() {
  return new Promise<ExtensionSessionResponse>((resolve, reject) => {
    const runtime = (
      window as Window & {
        chrome?: {
          runtime?: {
            lastError?: { message?: string };
            sendMessage: (
              extensionId: string,
              message: unknown,
              callback: (response: ExtensionSessionResponse) => void,
            ) => void;
          };
        };
      }
    ).chrome?.runtime;
    if (!runtime) {
      reject(
        new Error(
          "Trading Journal extension is not available in this browser.",
        ),
      );
      return;
    }
    runtime.sendMessage(
      TRADING_EXTENSION_ID,
      { type: "GET_COPIED_SESSION" },
      (response) => {
        if (runtime.lastError)
          reject(
            new Error(
              runtime.lastError.message ||
                "The extension could not be reached.",
            ),
          );
        else
          resolve(response ?? { error: "The extension returned no session." });
      },
    );
  });
}

function ChoiceField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly (readonly [string, string])[];
  onChange: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium text-foreground">
        {label}
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map(([option, text]) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={cn(
              "h-10 rounded-md border text-sm transition",
              value === option
                ? "border-primary/60 bg-primary/10 text-primary"
                : "border-border bg-control/30 text-muted hover:bg-control-hover",
            )}
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function TradeForm({
  instruments,
  imageContexts,
  timezone,
  trade,
}: {
  instruments: Instrument[];
  imageContexts: ImageContext[];
  timezone: string;
  trade?: Trade;
}) {
  const [state, action, pending] = useActionState(saveTrade, undefined);
  const fileInput = useRef<HTMLInputElement>(null);
  const existingFilesInput = useRef<HTMLInputElement>(null);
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
        storagePath: image.storage_path,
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
  const [cropTarget, setCropTarget] = useState<{
    kind: "new" | "existing";
    index: number;
  } | null>(null);
  const objectUrls = useRef(new Set<string>());
  const isStudy = mode === "study";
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

  function setCharts(next: Chart[]) {
    setChartsState(next);
    const transfer = new DataTransfer();
    next.forEach((chart) => transfer.items.add(chart.file));
    if (fileInput.current) fileInput.current.files = transfer.files;
  }

  function setExistingCharts(next: ExistingCrop[]) {
    setExistingCrops(next);
    const transfer = new DataTransfer();
    next.forEach((chart) => {
      if (chart.replacementFile) transfer.items.add(chart.replacementFile);
    });
    if (existingFilesInput.current)
      existingFilesInput.current.files = transfer.files;
  }

  async function rewriteExistingChartDate(
    chart: ExistingCrop,
    tradeDate: string,
  ) {
    const response = await fetch(chart.url);
    if (!response.ok) throw new Error("Existing chart could not be loaded");
    const source = new File([await response.blob()], `${chart.id}.webp`, {
      type: "image/webp",
    });
    const rewritten = await overwriteTradeChartDate(
      source,
      chart.capturePreset,
      tradeDate,
    );
    return new File([rewritten], `${chart.id}.webp`, {
      type: "image/webp",
      lastModified: rewritten.lastModified,
    });
  }

  async function loadExistingSource(chart: ExistingCrop) {
    if (chart.sourceFile) return chart.sourceFile;
    const response = await fetch(chart.url);
    if (!response.ok) throw new Error("Existing chart could not be loaded");
    const captured = new File([await response.blob()], `${chart.id}.webp`, {
      type: "image/webp",
    });
    return extractCapturedChart(captured, chart.capturePreset);
  }

  async function addFiles(
    files: FileList | null,
    suppliedMetadata?: (TradingJournalImageMetadata | null)[],
  ) {
    if (!files || optimizing) return;
    const available = Math.max(
      0,
      MAX_CHARTS - (trade?.images.length ?? 0) - charts.length,
    );
    const selected = Array.from(files);
    if (!selected.length) return;
    if (selected.length > available) {
      setUploadError(
        `Only ${available} chart slot${available === 1 ? " is" : "s are"} available. Remove charts or use a smaller draft session.`,
      );
      if (fileInput.current) fileInput.current.value = "";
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
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    setOptimizing(true);
    setUploadError(null);
    if (fileInput.current) fileInput.current.value = "";
    try {
      const metadata =
        suppliedMetadata ??
        (await Promise.all(selected.map(readTradingJournalMetadata)));
      const firstDetected = metadata.find((value) => value);
      if (firstDetected && charts.length === 0 && existingCrops.length === 0)
        setInstrument(firstDetected.symbol);
      const additions: Chart[] = [];
      for (let index = 0; index < selected.length; index++) {
        const source = selected[index]!;
        const embedded = metadata[index];
        const editableSource = embedded
          ? await extractCapturedChart(source, embedded.preset)
          : source;
        const result = embedded
          ? {
              file: editableSource,
              originalSize: source.size,
              optimized: true,
            }
          : await optimizeTradeChart(source);
        additions.push({
          file: result.file,
          sourceFile: editableSource,
          url: createChartUrl(result.file),
          contextId: defaultContextId,
          timeframe: embedded?.timeframe ?? "5min",
          instrumentSymbol: embedded?.symbol ?? instrument,
          capturePreset: embedded?.preset ?? "standard",
          isComposed: false,
          crop: DEFAULT_CROP,
          cropApplied: false,
          originalSize: result.originalSize,
          optimized: result.optimized,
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

  async function pasteSession() {
    if (optimizing) return;
    setUploadError(null);
    try {
      const response = await requestCopiedSession();
      if (response.error) throw new Error(response.error);
      if (!response.screenshots?.length)
        throw new Error("The copied session contains no screens.");
      if (response.expectedCount !== response.screenshots.length)
        throw new Error(
          `Session transfer incomplete: received ${response.screenshots.length} of ${response.expectedCount ?? "?"} screens.`,
        );
      if (response.tradeDate) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(response.tradeDate))
          throw new Error("The copied session contains an invalid trade date.");
        setDate(response.tradeDate);
      }
      const transfer = new DataTransfer();
      const metadata: (TradingJournalImageMetadata | null)[] = [];
      for (const screenshot of response.screenshots) {
        const blob = await (await fetch(screenshot.dataUrl)).blob();
        transfer.items.add(
          new File([blob], screenshot.name, {
            type: screenshot.type || blob.type || "image/png",
          }),
        );
        metadata.push(
          screenshot.symbol &&
            screenshot.timeframe &&
            screenshot.preset &&
            screenshot.capturedAt
            ? {
                signature: "trading-journal-capture",
                version: 1,
                symbol: screenshot.symbol,
                timeframe: screenshot.timeframe,
                preset: screenshot.preset,
                capturedAt: screenshot.capturedAt,
              }
            : null,
        );
      }
      await addFiles(transfer.files, metadata);
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : "The draft session could not be pasted.",
      );
    }
  }

  function removeChart(index: number) {
    revokeChartUrl(charts[index].url);
    setCharts(charts.filter((_, itemIndex) => itemIndex !== index));
  }

  async function changeTradeDate(nextDate: string) {
    setDate(nextDate);
    const composedCharts = charts.filter((chart) => chart.isComposed);
    if (!nextDate || (!composedCharts.length && !existingCrops.length)) return;
    setOptimizing(true);
    setUploadError(null);
    try {
      const rewritten = await Promise.all(
        charts.map(async (chart) =>
          chart.isComposed
            ? overwriteTradeChartDate(chart.file, chart.capturePreset, nextDate)
            : null,
        ),
      );
      const rewrittenExisting = await Promise.all(
        existingCrops.map((chart) => rewriteExistingChartDate(chart, nextDate)),
      );
      const next = charts.map((chart, index) => {
        const file = rewritten[index];
        if (!file) return chart;
        revokeChartUrl(chart.url);
        return { ...chart, file, url: createChartUrl(file) };
      });
      setCharts(next);
      setExistingCharts(
        existingCrops.map((chart, index) => {
          revokeChartUrl(chart.url);
          return {
            ...chart,
            replacementFile: rewrittenExisting[index],
            url: createChartUrl(rewrittenExisting[index]),
          };
        }),
      );
    } catch {
      setUploadError("The chart dates could not be updated. Please try again.");
    } finally {
      setOptimizing(false);
    }
  }

  function changeMode(nextMode: JournalMode) {
    setMode(nextMode);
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
      setExistingCharts(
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

  async function changeNewChartTimeframe(index: number, timeframe: string) {
    const target = charts[index];
    if (!target || target.timeframe === timeframe) return;
    if (!target.isComposed) {
      setCharts(
        charts.map((chart, chartIndex) =>
          chartIndex === index ? { ...chart, timeframe } : chart,
        ),
      );
      return;
    }
    setOptimizing(true);
    setUploadError(null);
    try {
      const file = await composeTradeChart(
        target.sourceFile,
        target.compositionCrop ?? DEFAULT_CROP,
        target.capturePreset,
        instrument,
        timeframe,
        date,
      );
      revokeChartUrl(target.url);
      setCharts(
        charts.map((chart, chartIndex) =>
          chartIndex === index
            ? {
                ...chart,
                file,
                url: createChartUrl(file),
                timeframe,
                instrumentSymbol: instrument,
              }
            : chart,
        ),
      );
    } catch {
      setUploadError("This chart timeframe could not be updated.");
    } finally {
      setOptimizing(false);
    }
  }

  async function changeExistingTimeframe(index: number, timeframe: string) {
    const target = existingCrops[index];
    if (!target || target.timeframe === timeframe) return;
    setOptimizing(true);
    setUploadError(null);
    try {
      const sourceFile = await loadExistingSource(target);
      const composed = await composeTradeChart(
        sourceFile,
        target.compositionCrop ?? target,
        target.capturePreset,
        instrument,
        timeframe,
        date,
      );
      const replacementFile = new File([composed], `${target.id}.webp`, {
        type: "image/webp",
        lastModified: composed.lastModified,
      });
      revokeChartUrl(target.url);
      setExistingCharts(
        existingCrops.map((chart, chartIndex) =>
          chartIndex === index
            ? {
                ...chart,
                ...DEFAULT_CROP,
                replacementFile,
                sourceFile,
                url: createChartUrl(replacementFile),
                timeframe,
                instrumentSymbol: instrument,
              }
            : chart,
        ),
      );
    } catch {
      setUploadError("This chart timeframe could not be updated.");
    } finally {
      setOptimizing(false);
    }
  }

  async function changeInstrument(nextInstrument: string) {
    if (nextInstrument === instrument) return;
    if (!charts.length && !existingCrops.length) {
      setInstrument(nextInstrument);
      return;
    }
    setOptimizing(true);
    setUploadError(null);
    try {
      const preparedExisting = await Promise.all(
        existingCrops.map(async (chart) => {
          const sourceFile = await loadExistingSource(chart);
          const composed = await composeTradeChart(
            sourceFile,
            chart.compositionCrop ?? chart,
            chart.capturePreset,
            nextInstrument,
            chart.timeframe,
            date,
          );
          return {
            replacementFile: new File([composed], `${chart.id}.webp`, {
              type: "image/webp",
              lastModified: composed.lastModified,
            }),
            sourceFile,
          };
        }),
      );
      const preparedNew = await Promise.all(
        charts.map(async (chart) =>
          chart.isComposed
            ? await composeTradeChart(
                chart.sourceFile,
                chart.compositionCrop ?? DEFAULT_CROP,
                chart.capturePreset,
                nextInstrument,
                chart.timeframe,
                date,
              )
            : null,
        ),
      );
      setExistingCharts(
        existingCrops.map((chart, index) => {
          revokeChartUrl(chart.url);
          const prepared = preparedExisting[index]!;
          return {
            ...chart,
            ...DEFAULT_CROP,
            ...prepared,
            url: createChartUrl(prepared.replacementFile),
            instrumentSymbol: nextInstrument,
          };
        }),
      );
      setCharts(
        charts.map((chart, index) => {
          const file = preparedNew[index];
          if (!file) return { ...chart, instrumentSymbol: nextInstrument };
          revokeChartUrl(chart.url);
          return {
            ...chart,
            file,
            url: createChartUrl(file),
            instrumentSymbol: nextInstrument,
          };
        }),
      );
      setInstrument(nextInstrument);
    } catch {
      setUploadError("The chart instrument could not be updated.");
    } finally {
      setOptimizing(false);
    }
  }
  const cropItem =
    cropTarget?.kind === "new"
      ? charts[cropTarget.index]
        ? {
            src: charts[cropTarget.index].url,
            crop:
              charts[cropTarget.index].compositionCrop ??
              charts[cropTarget.index].crop,
            preset: charts[cropTarget.index].capturePreset,
            allowTrim: true,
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
              allowTrim: true,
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
        const file = await composeTradeChart(
          target.sourceFile,
          crop,
          target.capturePreset,
          instrument,
          target.timeframe,
          date,
        );
        revokeChartUrl(target.url);
        const next = charts.map((item, index) =>
          index === cropTarget.index
            ? {
                ...item,
                file,
                url: createChartUrl(file),
                instrumentSymbol: instrument,
                isComposed: true,
                crop: DEFAULT_CROP,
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
        const composed = await composeTradeChart(
          sourceFile,
          crop,
          target.capturePreset,
          instrument,
          target.timeframe,
          date,
        );
        const replacementFile = new File([composed], `${target.id}.webp`, {
          type: "image/webp",
          lastModified: composed.lastModified,
        });
        revokeChartUrl(target.url);
        setExistingCharts(
          existingCrops.map((item, index) =>
            index === cropTarget.index
              ? {
                  ...item,
                  replacementFile,
                  sourceFile,
                  url: createChartUrl(replacementFile),
                  instrumentSymbol: instrument,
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
        action={action}
        noValidate
        onSubmit={(event) => {
          if (charts.some((chart) => !chart.isComposed)) {
            event.preventDefault();
            setUploadError("Frame every manual chart before saving the trade.");
          }
        }}
        className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,.9fr)]"
      >
        <input type="hidden" name="tradeId" value={trade?.id ?? ""} />
        <input
          ref={existingFilesInput}
          type="file"
          name="existingCharts"
          multiple
          hidden
        />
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
          name="existingImageCount"
          value={trade?.images.length ?? 0}
        />
        <input
          type="hidden"
          name="imageMeta"
          value={JSON.stringify(
            charts.map(
              ({
                contextId,
                timeframe,
                instrumentSymbol,
                capturePreset,
                isComposed,
                crop,
              }) => ({
                contextId,
                imageType: legacyTypeFor(contextId),
                timeframe,
                instrumentSymbol,
                capturePreset,
                isComposed,
                ...crop,
              }),
            ),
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
        <section className="surface p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider">
                Charts
              </h2>
              <p className="mt-1 text-sm text-muted">
                Add up to 6 PNG, JPEG or WebP charts.
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={optimizing}
              onClick={pasteSession}
            >
              <ClipboardPaste className="h-4 w-4" />
              Paste session
            </Button>
          </div>
          <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-primary/20 bg-primary/[0.025] text-muted transition hover:border-primary/45 hover:bg-primary/[0.055] hover:text-primary">
            <ImagePlus className="mb-3 h-6 w-6" />
            <span className="text-sm font-medium">Upload charts</span>
            <span className="mt-1 text-xs">10 MB maximum each</span>
            <input
              ref={fileInput}
              className="sr-only"
              type="file"
              name="charts"
              accept="image/png,image/jpeg,image/webp"
              multiple
              onChange={(event) => addFiles(event.target.files)}
            />
          </label>
          {existingCrops.length ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {existingCrops.map((chart, index) => (
                <div
                  key={chart.id}
                  className="overflow-hidden rounded-lg border border-border bg-surface"
                >
                  <TradeChartImage
                    image={{ signed_url: chart.url, ...chart }}
                    alt={`Existing chart ${index + 1}`}
                    interactive={false}
                  />
                  <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-[1fr_1fr_auto]">
                    <Select
                      aria-label={`Context for existing chart ${index + 1}`}
                      value={chart.contextId}
                      disabled={optimizing}
                      onChange={(event) =>
                        setExistingCharts(
                          existingCrops.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, contextId: event.target.value }
                              : item,
                          ),
                        )
                      }
                    >
                      {contextsFor(chart.contextId).map((context) => (
                        <option key={context.id} value={context.id}>
                          {context.name}
                          {context.archived ? " (Archived)" : ""}
                        </option>
                      ))}
                    </Select>
                    <Select
                      aria-label={`Timeframe for existing chart ${index + 1}`}
                      value={chart.timeframe}
                      disabled={optimizing}
                      onChange={(event) =>
                        void changeExistingTimeframe(index, event.target.value)
                      }
                    >
                      {TIMEFRAMES.map((timeframe) => (
                        <option key={timeframe}>{timeframe}</option>
                      ))}
                    </Select>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={optimizing}
                      onClick={() => void openExistingCrop(index)}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      Adjust
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {charts.map((chart, index) => (
              <div
                key={chart.url}
                className="overflow-hidden rounded-lg border border-border bg-surface"
              >
                <div className="relative">
                  <TradeChartImage
                    image={{ signed_url: chart.url, ...chart.crop }}
                    alt={`Chart ${index + 1}`}
                    interactive={false}
                    frameAspect={
                      chart.isComposed
                        ? chart.capturePreset === "standard"
                          ? "1:1"
                          : "4:3"
                        : chart.capturePreset === "wide"
                          ? "16:9"
                          : "4:3"
                    }
                  />
                  {chart.isComposed && chart.instrumentSymbol !== instrument ? (
                    <span className="absolute left-2 top-2 z-10 rounded border border-negative/50 bg-background/95 px-2 py-1 text-xs font-semibold text-negative">
                      Instrument conflict: {chart.instrumentSymbol}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    aria-label={`Remove chart ${index + 1}`}
                    onClick={() => removeChart(index)}
                    className="absolute right-2 top-2 z-10 grid h-7 w-7 place-items-center"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-[1fr_1fr_auto_auto]">
                  <Select
                    aria-label={`Context for chart ${index + 1}`}
                    value={chart.contextId}
                    onChange={(event) =>
                      setCharts(
                        charts.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, contextId: event.target.value }
                            : item,
                        ),
                      )
                    }
                  >
                    {contextsFor(chart.contextId).map((context) => (
                      <option key={context.id} value={context.id}>
                        {context.name}
                        {context.archived ? " (Archived)" : ""}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={chart.timeframe}
                    disabled={optimizing}
                    onChange={(event) =>
                      void changeNewChartTimeframe(index, event.target.value)
                    }
                  >
                    {TIMEFRAMES.map((timeframe) => (
                      <option key={timeframe}>{timeframe}</option>
                    ))}
                  </Select>
                  <Select
                    aria-label={`Preset for chart ${index + 1}`}
                    value={chart.capturePreset}
                    disabled={chart.isComposed}
                    onChange={(event) =>
                      setCharts(
                        charts.map((item, itemIndex) =>
                          itemIndex === index
                            ? {
                                ...item,
                                capturePreset: event.target.value as
                                  "standard" | "wide",
                                cropApplied: false,
                              }
                            : item,
                        ),
                      )
                    }
                  >
                    <option value="standard">Standard</option>
                    <option value="wide">Wide</option>
                  </Select>
                  <button
                    type="button"
                    aria-label={`Adjust chart ${index + 1}`}
                    disabled={optimizing}
                    onClick={() => setCropTarget({ kind: "new", index })}
                    className="control-square cursor-pointer disabled:opacity-45"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="surface p-5 sm:p-6">
          <JournalModeSelector value={mode} onChange={changeMode} />
          <section className="mt-6 rounded-xl border border-primary/10 bg-primary/[0.035] p-4">
            <div className="mb-4">
              <h2 className="text-sm font-semibold uppercase tracking-wider">
                Review
              </h2>
              <p className="mt-1 text-xs text-muted">
                Classify the opportunity and the quality of your execution.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <ChoiceField
                label="Validity"
                value={setupValidity}
                options={[
                  ["valid", "Valid"],
                  ["invalid", "Invalid"],
                ]}
                onChange={(value) =>
                  changeSetupValidity(value as SetupValidity)
                }
              />
              <ChoiceField
                label="Execution"
                value={executionQuality}
                options={[
                  ["good", "Good"],
                  ["bad", "Bad"],
                ]}
                onChange={(value) =>
                  changeExecutionQuality(value as ExecutionQuality)
                }
              />
            </div>
            {executionQuality === "bad" ? (
              <div className="mt-4">
                <Field label="Primary execution error" hint="Required">
                  <Select
                    value={executionError ?? ""}
                    onChange={(event) =>
                      setExecutionError(event.target.value as ExecutionError)
                    }
                    required
                  >
                    <option value="" disabled>
                      Choose a reason
                    </option>
                    {EXECUTION_ERRORS.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            ) : null}
          </section>
          <div className="mt-7 grid gap-5 sm:grid-cols-3">
            <Field label="Instrument">
              <Select
                value={instrument}
                disabled={optimizing}
                onChange={(event) => void changeInstrument(event.target.value)}
              >
                {instruments.map((item) => (
                  <option key={item.id} value={item.symbol}>
                    {item.symbol}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Market date">
              <Input
                name="tradeDate"
                type="date"
                max={`${zonedNow.year}-${zonedNow.month}-${zonedNow.day}`}
                value={date}
                onChange={(event) => void changeTradeDate(event.target.value)}
                disabled={optimizing}
                required
              />
            </Field>
            <Field label="Session">
              <Select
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
              </Select>
            </Field>
          </div>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-sm font-medium text-secondary">
                Direction
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(["long", "short"] as const).map((value) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => setDirection(value)}
                    className={cn(
                      "h-10 rounded-md border text-sm font-semibold uppercase",
                      direction === value
                        ? value === "long"
                          ? "border-emerald-700 bg-emerald-950/50 text-emerald-300"
                          : "border-red-800 bg-red-950/40 text-red-300"
                        : "border-border text-muted",
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
            <Field label="Realized R" hint="Result is derived automatically">
              <Input
                name="realizedR"
                type="number"
                step="0.1"
                value={realized}
                onChange={(event) => setRealized(Number(event.target.value))}
                required
              />
            </Field>
          </div>
          <div className="mt-5">
            <Field label="Notes">
              <Textarea
                name="notes"
                defaultValue={trade?.notes ?? ""}
                placeholder={
                  isStudy
                    ? "What did the historical price action teach you?"
                    : "Liquidity sweep → MSS → FVG…"
                }
              />
            </Field>
          </div>
          {state?.error || uploadError ? (
            <p
              role="alert"
              className="form-error mt-5 rounded-lg p-3.5 text-sm font-medium"
            >
              {state?.error ?? uploadError}
            </p>
          ) : null}
          <div className="mt-6 flex justify-end">
            <Button
              type="submit"
              size="lg"
              variant="primary"
              disabled={pending || optimizing}
              className="focus-visible:ring-primary/60"
            >
              {optimizing
                ? "Optimizing charts…"
                : pending
                  ? "Saving…"
                  : trade
                    ? "Save changes"
                    : `Save ${mode}`}
            </Button>
          </div>
        </section>
      </form>
      {cropItem ? (
        <ImageCropEditor
          src={cropItem.src}
          preset={cropItem.preset}
          initial={cropItem.crop}
          allowTrim={cropItem.allowTrim}
          onApply={applyCrop}
          onCancel={() => setCropTarget(null)}
        />
      ) : null}
    </>
  );
}

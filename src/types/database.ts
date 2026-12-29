export type Direction = "long" | "short";
export type TradeResult = "win" | "loss" | "be" | "open";
export type SetupValidity = "valid" | "invalid";
export type ExecutionQuality = "good" | "bad";
export type ExecutionError =
  | "hesitation"
  | "chase"
  | "oversize"
  | "early_entry"
  | "late_entry"
  | "extra_trade"
  | "other";
export type JournalMode = "live" | "study" | "practice";
export type TradingSession =
  | "asia"
  | "london"
  | "new_york_am"
  | "new_york_lunch"
  | "new_york_pm"
  | "other";
export type ImageType =
  "htf_analysis" | "setup" | "entry" | "management" | "exit" | "other";

export interface ImageContext {
  id: string;
  user_id: string;
  name: string;
  legacy_type: ImageType | null;
  position: number;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Instrument {
  id: string;
  symbol: string;
  display_name: string;
  asset_class: string;
  exchange: string | null;
  market_timezone: string;
}

/** A chart as it is displayed. */
export interface TradeImage {
  id: string;
  image_type: ImageType;
  context?: Pick<ImageContext, "legacy_type"> | null;
  timeframe: string;
  position: number;
  capture_preset: "standard" | "wide" | null;
  is_composed: boolean;
  /** Missing until the chart is loaded. */
  signed_url?: string | null;
}

/** What the trade form needs besides. */
export interface EditableTradeImage extends TradeImage {
  context_id: string | null;
  instrument_symbol: string | null;
  crop_x: number;
  crop_y: number;
  crop_width: number;
  crop_height: number;
  crop_zoom: number;
  crop_rotation: number;
}

/** The columns the app reads; the table has more, see `docs/DATABASE.md`. */
export interface Trade {
  id: string;
  trade_date: string;
  direction: Direction | null;
  result: TradeResult | null;
  realized_r: number | null;
  setup_validity: SetupValidity | null;
  execution_quality: ExecutionQuality | null;
  execution_error: ExecutionError | null;
  journal_mode: JournalMode;
  session: TradingSession;
  notes: string | null;
  created_at: string;
  instrument: Pick<Instrument, "symbol">;
  images: TradeImage[];
}

export interface EditableTrade extends Trade {
  images: EditableTradeImage[];
}

export type PlaybookSectionKind = "course" | "example";

export interface PlaybookSlide {
  id: string;
  section_id: string;
  storage_path: string;
  position: number;
  created_at: string;
  signed_url?: string | null;
}

export interface PlaybookSection {
  id: string;
  chapter_id: string;
  kind: PlaybookSectionKind;
  title: string | null;
  position: number;
  created_at: string;
  slides: PlaybookSlide[];
}

export interface PlaybookChapter {
  id: string;
  user_id: string;
  title: string;
  cover_path: string | null;
  position: number;
  created_at: string;
  updated_at: string;
  cover_url?: string | null;
  sections: PlaybookSection[];
}

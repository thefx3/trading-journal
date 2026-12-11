export type Direction = "long" | "short";
export type TradeResult = "win" | "loss" | "be" | "open";
export type SetupValidity = "valid" | "invalid";
export type ExecutionQuality = "good" | "bad";
export type TradeStatus = "taken" | "missed";
export type ExecutionError =
  | "hesitation"
  | "chase"
  | "oversize"
  | "early_entry"
  | "late_entry"
  | "extra_trade"
  | "other";
export type JournalMode = "live" | "study" | "practice";
export type Visibility = "private" | "followers" | "public";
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

export interface TradeImage {
  id: string;
  trade_id: string;
  storage_path: string;
  image_type: ImageType;
  context_id: string | null;
  context?: ImageContext | null;
  timeframe: string;
  position: number;
  created_at: string;
  crop_x: number;
  crop_y: number;
  crop_width: number;
  crop_height: number;
  crop_zoom: number;
  crop_rotation: number;
  aspect_ratio: "4:3";
  instrument_symbol: string | null;
  capture_preset: "standard" | "wide" | null;
  is_composed: boolean;
  signed_url?: string | null;
}

export interface StudyEntry {
  id: string;
  trade_id: string;
  position: number;
  entry_at: string;
  session: TradingSession;
  session_override: boolean;
  direction: Direction;
  planned_rr: number;
  result: TradeResult;
  realized_r: number;
  created_at?: string;
  updated_at?: string;
}

export interface Trade {
  id: string;
  user_id: string;
  instrument_id: string;
  trade_date: string;
  entry_at: string | null;
  direction: Direction | null;
  planned_rr: number | null;
  result: TradeResult | null;
  realized_r: number | null;
  setup_validity: SetupValidity | null;
  execution_quality: ExecutionQuality | null;
  trade_status: TradeStatus | null;
  theoretical_r: number | null;
  execution_error: ExecutionError | null;
  journal_mode: JournalMode;
  setup_found: boolean;
  session: TradingSession;
  session_override: boolean;
  notes: string | null;
  visibility: Visibility;
  created_at: string;
  updated_at: string;
  instrument: Instrument;
  images: TradeImage[];
  study_entries: StudyEntry[];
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

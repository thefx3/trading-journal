alter table public.profiles
  add column color_palette text not null default 'blue'
  check (color_palette in ('blue', 'sage', 'amber'));

alter table public.profiles
  add column compact_profile boolean not null default false;

create table public.image_contexts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  legacy_type public.trade_image_type,
  position smallint not null default 0 check (position >= 0),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create unique index image_contexts_user_legacy_type_key
  on public.image_contexts (user_id, legacy_type)
  where legacy_type is not null;

create index image_contexts_user_position_idx
  on public.image_contexts (user_id, position);

create trigger image_contexts_updated_at
  before update on public.image_contexts
  for each row execute function public.set_updated_at();

alter table public.image_contexts enable row level security;

create policy "image_contexts_select_own"
  on public.image_contexts for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "image_contexts_insert_own"
  on public.image_contexts for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "image_contexts_update_own"
  on public.image_contexts for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.seed_default_image_contexts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.image_contexts (user_id, name, legacy_type, position) values
    (new.id, 'HTF Analysis', 'htf_analysis', 0),
    (new.id, 'Context', 'setup', 1),
    (new.id, 'Entry', 'entry', 2),
    (new.id, 'Management', 'management', 3),
    (new.id, 'Exit', 'exit', 4),
    (new.id, 'Other', 'other', 5)
  on conflict do nothing;
  return new;
end;
$$;

create trigger seed_image_contexts_after_profile_insert
  after insert on public.profiles
  for each row execute function public.seed_default_image_contexts();

insert into public.image_contexts (user_id, name, legacy_type, position)
select p.id, defaults.name, defaults.legacy_type, defaults.position
from public.profiles p
cross join (
  values
    ('HTF Analysis', 'htf_analysis'::public.trade_image_type, 0),
    ('Context', 'setup'::public.trade_image_type, 1),
    ('Entry', 'entry'::public.trade_image_type, 2),
    ('Management', 'management'::public.trade_image_type, 3),
    ('Exit', 'exit'::public.trade_image_type, 4),
    ('Other', 'other'::public.trade_image_type, 5)
) as defaults(name, legacy_type, position)
on conflict do nothing;

alter table public.trade_images
  add column context_id uuid references public.image_contexts(id) on delete set null;

update public.trade_images image
set context_id = context.id
from public.trades trade
join public.image_contexts context on context.user_id = trade.user_id
where image.trade_id = trade.id
  and context.legacy_type = image.image_type
  and image.context_id is null;

create index trade_images_context_id_idx on public.trade_images (context_id);

create or replace function public.save_trade_bundle(
  p_trade jsonb,
  p_study_entries jsonb default '[]'::jsonb,
  p_images jsonb default '[]'::jsonb,
  p_existing_images jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_trade_id uuid := (p_trade ->> 'id')::uuid;
  item jsonb;
begin
  if (p_trade ->> 'user_id')::uuid is distinct from (select auth.uid()) then
    raise exception 'Trade owner does not match the authenticated user';
  end if;

  insert into public.trades (
    id, user_id, instrument_id, setup_id, trade_date, entry_at, direction,
    planned_rr, result, realized_r, journal_mode, setup_found, session,
    session_override, notes, visibility, setup_validity, execution_quality,
    trade_status, theoretical_r, execution_error
  ) values (
    v_trade_id, (p_trade ->> 'user_id')::uuid,
    (p_trade ->> 'instrument_id')::uuid, null,
    (p_trade ->> 'trade_date')::date, null,
    (p_trade ->> 'direction')::public.trade_direction, null,
    (p_trade ->> 'result')::public.trade_result,
    (p_trade ->> 'realized_r')::numeric,
    (p_trade ->> 'journal_mode')::public.journal_mode, true,
    (p_trade ->> 'session')::public.trading_session, true,
    nullif(p_trade ->> 'notes', ''), 'private'::public.trade_visibility,
    (p_trade ->> 'setup_validity')::public.setup_validity,
    (p_trade ->> 'execution_quality')::public.execution_quality,
    (p_trade ->> 'trade_status')::public.trade_status, null,
    nullif(p_trade ->> 'execution_error', '')::public.execution_error
  )
  on conflict (id) do update set
    instrument_id = excluded.instrument_id,
    setup_id = null,
    trade_date = excluded.trade_date,
    entry_at = null,
    direction = excluded.direction,
    planned_rr = null,
    result = excluded.result,
    realized_r = excluded.realized_r,
    journal_mode = excluded.journal_mode,
    setup_found = true,
    session = excluded.session,
    session_override = true,
    notes = excluded.notes,
    setup_validity = excluded.setup_validity,
    execution_quality = excluded.execution_quality,
    trade_status = excluded.trade_status,
    theoretical_r = null,
    execution_error = excluded.execution_error;

  delete from public.study_entries where trade_id = v_trade_id;

  for item in select value from jsonb_array_elements(p_images) loop
    insert into public.trade_images (
      trade_id, storage_path, image_type, context_id, timeframe,
      instrument_symbol, capture_preset, is_composed, position, crop_x,
      crop_y, crop_width, crop_height, crop_zoom, crop_rotation, aspect_ratio
    ) values (
      v_trade_id, item ->> 'storage_path',
      (item ->> 'image_type')::public.trade_image_type,
      nullif(item ->> 'context_id', '')::uuid,
      item ->> 'timeframe', item ->> 'instrument_symbol',
      item ->> 'capture_preset', (item ->> 'is_composed')::boolean,
      (item ->> 'position')::integer, (item ->> 'crop_x')::numeric,
      (item ->> 'crop_y')::numeric, (item ->> 'crop_width')::numeric,
      (item ->> 'crop_height')::numeric, (item ->> 'crop_zoom')::numeric,
      (item ->> 'crop_rotation')::numeric, item ->> 'aspect_ratio'
    );
  end loop;

  for item in select value from jsonb_array_elements(p_existing_images) loop
    update public.trade_images set
      image_type = (item ->> 'image_type')::public.trade_image_type,
      context_id = nullif(item ->> 'context_id', '')::uuid,
      timeframe = item ->> 'timeframe',
      instrument_symbol = item ->> 'instrument_symbol',
      crop_x = (item ->> 'crop_x')::numeric,
      crop_y = (item ->> 'crop_y')::numeric,
      crop_width = (item ->> 'crop_width')::numeric,
      crop_height = (item ->> 'crop_height')::numeric,
      crop_zoom = (item ->> 'crop_zoom')::numeric,
      crop_rotation = (item ->> 'crop_rotation')::numeric,
      aspect_ratio = item ->> 'aspect_ratio'
    where id = (item ->> 'id')::uuid and trade_id = v_trade_id;
  end loop;

  return v_trade_id;
end;
$$;

revoke all on function public.save_trade_bundle(jsonb, jsonb, jsonb, jsonb) from public;
grant execute on function public.save_trade_bundle(jsonb, jsonb, jsonb, jsonb) to authenticated;

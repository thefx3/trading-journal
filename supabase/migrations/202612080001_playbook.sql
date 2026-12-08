create type public.playbook_section_kind as enum ('course', 'example');

create table public.playbook_chapters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(title) between 1 and 120),
  cover_path text,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.playbook_sections (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.playbook_chapters(id) on delete cascade,
  kind public.playbook_section_kind not null,
  title text check (title is null or length(title) <= 120),
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now()
);

create table public.playbook_slides (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.playbook_sections(id) on delete cascade,
  storage_path text not null unique,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now()
);

create unique index playbook_one_course_per_chapter
  on public.playbook_sections(chapter_id)
  where kind = 'course';
create index playbook_chapters_user_position
  on public.playbook_chapters(user_id, position, created_at);
create index playbook_sections_chapter_position
  on public.playbook_sections(chapter_id, position);
create index playbook_slides_section_position
  on public.playbook_slides(section_id, position);

create trigger playbook_chapters_updated_at
  before update on public.playbook_chapters
  for each row execute function public.set_updated_at();

alter table public.playbook_chapters enable row level security;
alter table public.playbook_sections enable row level security;
alter table public.playbook_slides enable row level security;

create policy "playbook_chapters_select_own" on public.playbook_chapters
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "playbook_chapters_insert_own" on public.playbook_chapters
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "playbook_chapters_update_own" on public.playbook_chapters
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "playbook_chapters_delete_own" on public.playbook_chapters
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "playbook_sections_select_own" on public.playbook_sections
  for select to authenticated using (exists (
    select 1 from public.playbook_chapters chapter
    where chapter.id = chapter_id and chapter.user_id = (select auth.uid())
  ));
create policy "playbook_sections_insert_own" on public.playbook_sections
  for insert to authenticated with check (exists (
    select 1 from public.playbook_chapters chapter
    where chapter.id = chapter_id and chapter.user_id = (select auth.uid())
  ));
create policy "playbook_sections_update_own" on public.playbook_sections
  for update to authenticated using (exists (
    select 1 from public.playbook_chapters chapter
    where chapter.id = chapter_id and chapter.user_id = (select auth.uid())
  ));
create policy "playbook_sections_delete_own" on public.playbook_sections
  for delete to authenticated using (exists (
    select 1 from public.playbook_chapters chapter
    where chapter.id = chapter_id and chapter.user_id = (select auth.uid())
  ));

create policy "playbook_slides_select_own" on public.playbook_slides
  for select to authenticated using (exists (
    select 1
    from public.playbook_sections section
    join public.playbook_chapters chapter on chapter.id = section.chapter_id
    where section.id = section_id and chapter.user_id = (select auth.uid())
  ));
create policy "playbook_slides_insert_own" on public.playbook_slides
  for insert to authenticated with check (exists (
    select 1
    from public.playbook_sections section
    join public.playbook_chapters chapter on chapter.id = section.chapter_id
    where section.id = section_id and chapter.user_id = (select auth.uid())
  ));
create policy "playbook_slides_update_own" on public.playbook_slides
  for update to authenticated using (exists (
    select 1
    from public.playbook_sections section
    join public.playbook_chapters chapter on chapter.id = section.chapter_id
    where section.id = section_id and chapter.user_id = (select auth.uid())
  ));
create policy "playbook_slides_delete_own" on public.playbook_slides
  for delete to authenticated using (exists (
    select 1
    from public.playbook_sections section
    join public.playbook_chapters chapter on chapter.id = section.chapter_id
    where section.id = section_id and chapter.user_id = (select auth.uid())
  ));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'playbook-media',
  'playbook-media',
  false,
  15728640,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "playbook_objects_select_own" on storage.objects
  for select to authenticated using (
    bucket_id = 'playbook-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "playbook_objects_insert_own" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'playbook-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "playbook_objects_update_own" on storage.objects
  for update to authenticated using (
    bucket_id = 'playbook-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "playbook_objects_delete_own" on storage.objects
  for delete to authenticated using (
    bucket_id = 'playbook-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create or replace function public.save_playbook_bundle(
  p_chapter jsonb,
  p_sections jsonb,
  p_slides jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_chapter_id uuid := (p_chapter ->> 'id')::uuid;
  item jsonb;
begin
  if (p_chapter ->> 'user_id')::uuid is distinct from (select auth.uid()) then
    raise exception 'Playbook owner does not match the authenticated user';
  end if;

  insert into public.playbook_chapters (
    id, user_id, title, cover_path, position
  ) values (
    v_chapter_id,
    (p_chapter ->> 'user_id')::uuid,
    trim(p_chapter ->> 'title'),
    nullif(p_chapter ->> 'cover_path', ''),
    coalesce((p_chapter ->> 'position')::integer, 0)
  )
  on conflict (id) do update set
    title = excluded.title,
    cover_path = excluded.cover_path,
    position = excluded.position;

  delete from public.playbook_sections where chapter_id = v_chapter_id;

  for item in select value from jsonb_array_elements(p_sections)
  loop
    insert into public.playbook_sections (
      id, chapter_id, kind, title, position
    ) values (
      (item ->> 'id')::uuid,
      v_chapter_id,
      (item ->> 'kind')::public.playbook_section_kind,
      nullif(trim(item ->> 'title'), ''),
      (item ->> 'position')::integer
    );
  end loop;

  for item in select value from jsonb_array_elements(p_slides)
  loop
    insert into public.playbook_slides (
      id, section_id, storage_path, position
    ) values (
      (item ->> 'id')::uuid,
      (item ->> 'section_id')::uuid,
      item ->> 'storage_path',
      (item ->> 'position')::integer
    );
  end loop;

  return v_chapter_id;
end;
$$;

revoke all on function public.save_playbook_bundle(jsonb, jsonb, jsonb) from public;
grant execute on function public.save_playbook_bundle(jsonb, jsonb, jsonb) to authenticated;

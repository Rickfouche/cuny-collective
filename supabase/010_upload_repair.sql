-- Run in CUNY Collective only. Keeps existing records and enforces private storage.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('collective-content','collective-content',false,20971520,array['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','audio/mpeg','audio/wav','video/mp4','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do update set public=false, file_size_limit=excluded.file_size_limit, allowed_mime_types=excluded.allowed_mime_types;
create table if not exists public.collective_content (
 id uuid primary key default gen_random_uuid(),
 pin_id uuid not null references public.collective_pins(id) on delete cascade,
 name text not null check(length(name) between 1 and 250),
 kind text not null check(kind in ('file','link')),
 storage_path text unique,
 url text,
 mime_type text,
 file_size bigint,
 created_at timestamptz not null default now(),
 check ((kind='file' and storage_path is not null and url is null and split_part(storage_path,'/',1)=pin_id::text) or (kind='link' and storage_path is null and url ~* '^https?://'))
);
alter table public.collective_content enable row level security;
revoke all on public.collective_content from anon,authenticated;
grant select,insert,update,delete on public.collective_content to authenticated;
drop policy if exists content_read on public.collective_content;
create policy content_read on public.collective_content for select to authenticated using (exists(select 1 from public.collective_pins p where p.id=pin_id));
drop policy if exists content_insert on public.collective_content;
create policy content_insert on public.collective_content for insert to authenticated with check (exists(select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid()));
drop policy if exists content_update on public.collective_content;
create policy content_update on public.collective_content for update to authenticated using (exists(select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid())) with check (exists(select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid()));
drop policy if exists content_delete on public.collective_content;
create policy content_delete on public.collective_content for delete to authenticated using (exists(select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid()));
drop policy if exists collective_storage_read on storage.objects;
create policy collective_storage_read on storage.objects for select to authenticated using (bucket_id='collective-content' and exists(select 1 from public.collective_pins p where p.id::text=(storage.foldername(storage.objects.name))[1]));
drop policy if exists collective_storage_insert on storage.objects;
create policy collective_storage_insert on storage.objects for insert to authenticated with check (bucket_id='collective-content' and exists(select 1 from public.collective_pins p where p.id::text=(storage.foldername(storage.objects.name))[1] and p.owner_id=auth.uid()));
drop policy if exists collective_storage_delete on storage.objects;
create policy collective_storage_delete on storage.objects for delete to authenticated using (bucket_id='collective-content' and exists(select 1 from public.collective_pins p where p.id::text=(storage.foldername(storage.objects.name))[1] and p.owner_id=auth.uid()));

alter table public.collective_content add column if not exists folder_name text not null default '' check (length(folder_name)<=120);
alter table public.collective_content add column if not exists is_cover boolean not null default false;
alter table public.collective_content drop constraint if exists collective_cover_image_only;
alter table public.collective_content add constraint collective_cover_image_only check (not is_cover or (kind='file' and mime_type in ('image/jpeg','image/png','image/webp','image/gif')));
create unique index if not exists collective_one_cover on public.collective_content(pin_id) where is_cover;
create or replace function public.collective_set_cover(p_pin uuid,p_content uuid)
returns void language plpgsql security invoker set search_path = public as $$
begin
  perform 1 from public.collective_pins where id=p_pin and owner_id=auth.uid() for update;
  if not found then raise exception 'Pin not owned by current user'; end if;
  if p_content is not null and not exists(select 1 from public.collective_content where id=p_content and pin_id=p_pin and kind='file' and mime_type in ('image/jpeg','image/png','image/webp','image/gif')) then raise exception 'Choose an image from this pin'; end if;
  update public.collective_content set is_cover=false where pin_id=p_pin and is_cover;
  if p_content is not null then update public.collective_content set is_cover=true where id=p_content and pin_id=p_pin; end if;
end; $$;
revoke all on function public.collective_set_cover(uuid,uuid) from public,anon;
grant execute on function public.collective_set_cover(uuid,uuid) to authenticated;


-- Personal workspace data is visible only to the pin owner.
create table if not exists public.collective_pin_people (
 id uuid primary key default gen_random_uuid(), pin_id uuid not null references public.collective_pins(id) on delete cascade,
 name text not null check(length(trim(name)) between 1 and 120), role_in_context text not null default '', notes text not null default '', created_at timestamptz not null default now()
);
create table if not exists public.collective_pin_tasks (
 id uuid primary key default gen_random_uuid(), pin_id uuid not null references public.collective_pins(id) on delete cascade,
 title text not null check(length(trim(title)) between 1 and 120), is_complete boolean not null default false, completed_at timestamptz, created_at timestamptz not null default now()
);
alter table public.collective_pin_people enable row level security;
revoke all on public.collective_pin_people from anon, authenticated;
grant select, insert, update, delete on public.collective_pin_people to authenticated;
create index if not exists collective_pin_people_pin_idx on public.collective_pin_people(pin_id);
drop policy if exists pin_owner_workspace on public.collective_pin_people;
create policy pin_owner_workspace on public.collective_pin_people for all to authenticated using (exists (select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid())) with check (exists (select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid()));
alter table public.collective_pin_tasks enable row level security;
revoke all on public.collective_pin_tasks from anon, authenticated;
grant select, insert, update, delete on public.collective_pin_tasks to authenticated;
create index if not exists collective_pin_tasks_pin_idx on public.collective_pin_tasks(pin_id);
drop policy if exists pin_owner_workspace on public.collective_pin_tasks;
create policy pin_owner_workspace on public.collective_pin_tasks for all to authenticated using (exists (select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid())) with check (exists (select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid()));
notify pgrst, 'reload schema';
commit;

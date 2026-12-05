begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('collective-content','collective-content',false,20971520,array['image/jpeg','image/png','image/webp','image/gif','application/pdf','text/plain','audio/mpeg','audio/wav','video/mp4','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do nothing;
create table public.collective_content (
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
create policy content_read on public.collective_content for select to authenticated using (exists(select 1 from public.collective_pins p where p.id=pin_id));
create policy content_insert on public.collective_content for insert to authenticated with check (exists(select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid()));
create policy content_update on public.collective_content for update to authenticated using (exists(select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid())) with check (exists(select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid()));
create policy content_delete on public.collective_content for delete to authenticated using (exists(select 1 from public.collective_pins p where p.id=pin_id and p.owner_id=auth.uid()));
create policy collective_storage_read on storage.objects for select to authenticated using (bucket_id='collective-content' and exists(select 1 from public.collective_pins p where p.id::text=(storage.foldername(name))[1]));
create policy collective_storage_insert on storage.objects for insert to authenticated with check (bucket_id='collective-content' and exists(select 1 from public.collective_pins p where p.id::text=(storage.foldername(name))[1] and p.owner_id=auth.uid()));
create policy collective_storage_delete on storage.objects for delete to authenticated using (bucket_id='collective-content' and exists(select 1 from public.collective_pins p where p.id::text=(storage.foldername(name))[1] and p.owner_id=auth.uid()));
commit;

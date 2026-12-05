begin;
alter table public.collective_content add column if not exists folder_name text not null default '' check (length(folder_name)<=120);
alter table public.collective_content add column if not exists is_cover boolean not null default false;
alter table public.collective_content add constraint collective_cover_image_only check (not is_cover or (kind='file' and mime_type in ('image/jpeg','image/png','image/webp','image/gif')));
create unique index collective_one_cover on public.collective_content(pin_id) where is_cover;
create function public.collective_set_cover(p_pin uuid,p_content uuid)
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
commit;

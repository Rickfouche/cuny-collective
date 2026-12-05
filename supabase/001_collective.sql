-- Run only in the new CUNY Collective Supabase project.
create table public.collective_pins (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 author_name text not null default 'Student', title text not null check(length(trim(title)) between 1 and 200), notes text not null default '', course_code text not null default '', campus_id text,
 latitude double precision not null check(latitude between -90 and 90), longitude double precision not null check(longitude between -180 and 180),
 category text not null check(category in ('notes','events','community','questions','opportunities','housing','resources')),
 visibility text not null default 'private' check(visibility in ('private','collective')), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.collective_collections (id uuid primary key default gen_random_uuid(), owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade, name text not null check(length(trim(name)) between 1 and 120));
create table public.collective_collection_pins (collection_id uuid references public.collective_collections(id) on delete cascade, pin_id uuid references public.collective_pins(id) on delete cascade, primary key(collection_id,pin_id));
create table public.collective_favorites (owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade, pin_id uuid references public.collective_pins(id) on delete cascade, primary key(owner_id,pin_id));
create index collective_pins_created on public.collective_pins(created_at desc);
create index collective_pins_owner on public.collective_pins(owner_id);
alter table public.collective_pins enable row level security;
alter table public.collective_collections enable row level security;
alter table public.collective_collection_pins enable row level security;
alter table public.collective_favorites enable row level security;
create policy pin_read on public.collective_pins for select to authenticated using(owner_id=auth.uid() or visibility='collective');
create policy pin_insert on public.collective_pins for insert to authenticated with check(owner_id=auth.uid());
create policy pin_update on public.collective_pins for update to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy pin_delete on public.collective_pins for delete to authenticated using(owner_id=auth.uid());
create policy collection_owner on public.collective_collections for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy membership_read on public.collective_collection_pins for select to authenticated using(exists(select 1 from public.collective_collections c where c.id=collection_id and c.owner_id=auth.uid()) and exists(select 1 from public.collective_pins p where p.id=pin_id));
create policy membership_insert on public.collective_collection_pins for insert to authenticated with check(exists(select 1 from public.collective_collections c where c.id=collection_id and c.owner_id=auth.uid()) and exists(select 1 from public.collective_pins p where p.id=pin_id));
create policy membership_delete on public.collective_collection_pins for delete to authenticated using(exists(select 1 from public.collective_collections c where c.id=collection_id and c.owner_id=auth.uid()));
create policy favorite_read on public.collective_favorites for select to authenticated using(owner_id=auth.uid() and exists(select 1 from public.collective_pins p where p.id=pin_id));
create policy favorite_insert on public.collective_favorites for insert to authenticated with check(owner_id=auth.uid() and exists(select 1 from public.collective_pins p where p.id=pin_id));
create policy favorite_delete on public.collective_favorites for delete to authenticated using(owner_id=auth.uid());
create function public.collective_touch_pin() returns trigger language plpgsql set search_path=public as $$ begin new.updated_at=now(); new.created_at=old.created_at; return new; end $$;
create trigger collective_touch before update on public.collective_pins for each row execute function public.collective_touch_pin();

-- Run in the CUNY Collective project only.
do $$
begin
 if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='collective_pins') then
   alter publication supabase_realtime add table public.collective_pins;
 end if;
end $$;

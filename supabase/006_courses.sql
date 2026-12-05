begin;
create table if not exists public.collective_courses (
 campus_id text not null, course_code text not null, title text not null, source_url text not null,
 primary key(campus_id,course_code)
);
alter table public.collective_courses enable row level security;
create policy courses_read on public.collective_courses for select to authenticated using (true);
grant select on public.collective_courses to authenticated;
revoke all on public.collective_courses from anon;
insert into public.collective_courses values
('bmcc','ENG 101','English Composition','https://bmcc.catalog.cuny.edu/courses/0883611'),
('bmcc','MAT 161.5','Mathematics Literacy and Quantitative Reasoning','https://bmcc.catalog.cuny.edu/courses/1356871'),
('bmcc','MMP 100','Introduction to Multimedia','https://bmcc.catalog.cuny.edu/courses/0889691'),
('bmcc','SPE 100','Fundamentals of Public Speaking','https://bmcc.catalog.cuny.edu/courses/0896561'),
('bmcc','MMA 100','Foundations of Digital Graphic Design','https://bmcc.catalog.cuny.edu/departments/MAT-BMC/courses'),
('bmcc','MMP 200','Multimedia Design','https://bmcc.catalog.cuny.edu/departments/MAT-BMC/courses')
on conflict (campus_id,course_code) do update set title=excluded.title,source_url=excluded.source_url;
alter table public.collective_collections add column if not exists campus_id text, add column if not exists course_code text;
commit;

create table if not exists public.candidate_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  document_type text not null default 'resume' check (document_type = 'resume'),
  source text not null default 'paste' check (source in ('paste', 'upload')),
  file_name text,
  content text not null,
  analysis jsonb,
  analysis_status text not null default 'pending' check (analysis_status in ('pending', 'processing', 'complete', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, document_type)
);

create table if not exists public.job_descriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  title text,
  content text not null,
  analysis jsonb,
  analysis_status text not null default 'pending' check (analysis_status in ('pending', 'processing', 'complete', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.candidate_documents enable row level security;
alter table public.job_descriptions enable row level security;

create policy "Users can read their own candidate documents"
  on public.candidate_documents for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own candidate documents"
  on public.candidate_documents for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own candidate documents"
  on public.candidate_documents for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can read their own job description"
  on public.job_descriptions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own job description"
  on public.job_descriptions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own job description"
  on public.job_descriptions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists candidate_documents_set_updated_at on public.candidate_documents;
create trigger candidate_documents_set_updated_at
before update on public.candidate_documents
for each row execute function public.set_updated_at();

drop trigger if exists job_descriptions_set_updated_at on public.job_descriptions;
create trigger job_descriptions_set_updated_at
before update on public.job_descriptions
for each row execute function public.set_updated_at();

create index if not exists candidate_documents_user_updated_idx
  on public.candidate_documents (user_id, updated_at desc);

create index if not exists job_descriptions_user_updated_idx
  on public.job_descriptions (user_id, updated_at desc);
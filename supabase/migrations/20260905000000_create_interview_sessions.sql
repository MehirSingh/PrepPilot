create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  questions jsonb not null default '[]'::jsonb,
  answers jsonb not null default '[]'::jsonb,
  status text not null default 'in_progress',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.interview_sessions enable row level security;

grant select, insert, update on public.interview_sessions to authenticated;

create policy "Users can read their own interview sessions"
  on public.interview_sessions for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own interview sessions"
  on public.interview_sessions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own interview sessions"
  on public.interview_sessions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists interview_sessions_set_updated_at on public.interview_sessions;
create trigger interview_sessions_set_updated_at
before update on public.interview_sessions
for each row execute function public.set_updated_at();

create index if not exists interview_sessions_user_updated_idx
  on public.interview_sessions (user_id, updated_at desc);

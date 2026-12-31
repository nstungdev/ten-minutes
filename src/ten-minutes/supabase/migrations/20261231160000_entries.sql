-- Phrases and vocabulary words, with their study progress. Each row belongs to one user.
create table public.entries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- Rises with each new row, so the highest is the newest.
  position bigint generated always as identity,
  kind text not null check (kind in ('phrase', 'word')),
  text text not null check (text <> ''),
  meaning text not null check (meaning <> ''),
  -- Only for words, and null when left empty.
  pronunciation text,
  part_of_speech text,
  example text,
  -- Null until the entry is studied. The date is a day on the user's device.
  times_remembered integer check (times_remembered >= 0),
  due_date date
);

create index entries_user_id_position on public.entries (user_id, position);

-- Anyone can find the app's key, so these rules are what keeps the data private.
alter table public.entries enable row level security;
revoke all on public.entries from anon, authenticated;
grant select, insert, update, delete on public.entries to authenticated;

create policy "Users can only use their own entries" on public.entries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- "What should I bake next?" votes: run once in Supabase > SQL Editor.
create table if not exists polls (
  id uuid primary key default gen_random_uuid(),
  question text not null default 'what should i bake next?',
  options text[] not null check (array_length(options, 1) between 2 and 4),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references polls(id) on delete cascade,
  option_index integer not null check (option_index >= 0),
  voter text not null,               -- an anonymous id kept in the voter's browser
  created_at timestamptz not null default now(),
  unique (poll_id, voter)            -- one vote per person per poll
);

alter table polls enable row level security;
alter table poll_votes enable row level security;

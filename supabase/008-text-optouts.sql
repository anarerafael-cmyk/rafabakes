-- STOP / START replies: run once in Supabase > SQL Editor.
-- Anyone who replied STOP. Twilio blocks all texts to them until they reply START.
create table if not exists sms_optouts (
  phone text primary key,              -- +1XXXXXXXXXX
  opted_out_at timestamptz not null default now()
);
alter table sms_optouts enable row level security;

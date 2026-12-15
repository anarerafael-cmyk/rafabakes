-- Texting: run once in Supabase > SQL Editor.
-- Remembers which texts already went out, so nobody gets the same text twice.
alter table orders add column if not exists confirm_texted_at timestamptz;
alter table orders add column if not exists reminder_texted_at timestamptz;
alter table drops add column if not exists alert_texted_at timestamptz;
alter table drops add column if not exists alert_texted_count integer;

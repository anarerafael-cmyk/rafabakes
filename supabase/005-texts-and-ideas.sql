-- Text sign-ups and bake suggestions: run once in Supabase > SQL Editor.

-- People who asked for a text when a drop opens.
create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,          -- stored as +1XXXXXXXXXX
  name text,
  source text not null default 'signup' check (source in ('signup','checkout')),
  consent_text text not null,          -- the exact words they agreed to
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz          -- set when they opt out (reply STOP or removed)
);
alter table subscribers enable row level security;

-- "What should I bake next?" ideas.
create table if not exists suggestions (
  id uuid primary key default gen_random_uuid(),
  name text,
  kind text not null default 'bake' check (kind in ('bake','inclusion','other')),
  body text not null,
  status text not null default 'new' check (status in ('new','seen')),
  created_at timestamptz not null default now()
);
alter table suggestions enable row level security;

-- Anyone who already ticked "text me when the next drop opens" at checkout joins the list.
insert into subscribers (phone, name, source, consent_text)
select distinct on (p) p, customer_name, 'checkout', 'Checked "Text me when the next drop opens" at checkout'
from (
  select customer_name,
         '+1' || right(regexp_replace(customer_phone, '\D', '', 'g'), 10) as p
  from orders
  where wants_drop_texts and length(regexp_replace(customer_phone, '\D', '', 'g')) >= 10
  order by created_at desc
) o
on conflict (phone) do nothing;

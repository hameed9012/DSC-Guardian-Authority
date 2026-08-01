-- DeadScope bot — v0.1 (identity + roster)
-- Neon Postgres. Run once: psql "$DATABASE_URL" -f db/schema.sql
-- (or paste into the Neon SQL editor).

create extension if not exists "pgcrypto";

create table if not exists members (
  discord_id       text primary key,
  callsign_number  int  not null check (callsign_number between 1 and 40),
  rank             text not null check (rank in (
                     'head-of-organization','underboss','tenente',
                     'elite-soldier','soldier','senior-enforcer','enforcer')),
  rp_name          text not null,
  nickname         text,                       -- street name: "Axe", "Ghost". Shown only in /identity view.
  status           text not null default 'active' check (status in ('active','dismissed')),
  joined_at        timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Portal login credential: a bot-issued access code (salted scrypt hash).
-- Added via ALTER so re-running against an existing members table is safe.
alter table members add column if not exists access_code_hash   text;
alter table members add column if not exists access_code_set_at  timestamptz;

-- Two active members can never hold the same callsign. Dismissed members release
-- their number back to the pool, so this index only covers active rows.
create unique index if not exists members_active_callsign_uniq
  on members (callsign_number)
  where status = 'active';

create table if not exists roster_events (
  id                uuid primary key default gen_random_uuid(),
  actor_discord_id  text not null,
  target_discord_id text not null,
  action            text not null,
  detail            text,
  at                timestamptz not null default now()
);

create table if not exists roster_config (
  guild_id   text primary key,
  channel_id text,
  message_id text
);

create table if not exists shipments (
  id                    uuid primary key default gen_random_uuid(),
  type                  text not null check (type in ('animal','weapon','supply')),
  logged_by_discord_id  text not null,
  logged_by_callsign    int  not null,
  origin                text not null,
  destination           text not null,
  quantity              int  not null check (quantity >= 1),
  notes                 text,
  at                    timestamptz not null default now()
);

create index if not exists shipments_at_idx on shipments (at desc);
create index if not exists shipments_type_idx on shipments (type);

-- The two books. white = on the record, black = off it. They are not meant to
-- reconcile with each other; each is its own running tally.
create table if not exists ledger_entries (
  id           uuid primary key default gen_random_uuid(),
  book         text not null check (book in ('white','black')),
  direction    text not null check (direction in ('inflow','outflow')),
  amount       int  not null check (amount >= 1),        -- whole dollars
  reason       text not null,
  source       text not null default 'manual',            -- manual | order | donation | payroll
  ref          text,                                       -- e.g. order number
  created_by   text not null,                              -- discord id
  at           timestamptz not null default now()
);
create index if not exists ledger_book_idx on ledger_entries (book, at desc);

create table if not exists orders (
  id             uuid primary key default gen_random_uuid(),
  order_seq      bigserial unique,                         -- human-readable order number
  customer       text not null,
  service_level  text,                                     -- Level 1..5 from the request form
  details        text,
  status         text not null default 'open'
                   check (status in ('open','claimed','fulfilled','done','cancelled')),
  amount         int check (amount is null or amount >= 1),
  claimed_by     text,                                     -- discord id
  created_by     text not null,
  ledger_entry_id uuid references ledger_entries(id),      -- set exactly once, on done
  channel_id     text,
  message_id     text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists orders_status_idx on orders (status, created_at desc);

-- Phase 2 (website) note: the site should connect through a separate, read-only
-- Postgres role scoped to the safe columns — never the bot's full-access URL.

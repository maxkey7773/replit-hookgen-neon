-- Neon/Postgres schema for HookGen Pro MVP
create table if not exists trends (
  id bigserial primary key,
  platform text not null,
  niche text not null,
  title text not null,
  type text not null default 'sound',
  growth int not null default 0,
  uses bigint not null default 0,
  score int not null default 0,
  peak text,
  sound_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists trends_platform_idx on trends(platform);
create index if not exists trends_niche_idx on trends(niche);
create index if not exists trends_score_idx on trends(score desc);

create table if not exists saves (
  id bigserial primary key,
  user_id text not null,
  kind text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists saves_user_idx on saves(user_id);
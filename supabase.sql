create table if not exists founders (
  id uuid primary key,
  email text,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists profile_events (
  id bigserial primary key,
  founder_id uuid not null references founders(id) on delete cascade,
  issue_no int not null,
  field text not null,
  before text,
  after text,
  why text not null,
  topic text,
  source text not null check (source in ('rule','free_text')),
  created_at timestamptz not null default now()
);
create index if not exists profile_events_founder on profile_events (founder_id, issue_no);
-- The app talks to these tables with the service-role key from server code only.
alter table founders enable row level security;
alter table profile_events enable row level security;

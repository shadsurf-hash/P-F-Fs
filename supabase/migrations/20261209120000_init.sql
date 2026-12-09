create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  is_premium boolean not null default false,
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  constraint username_format check (username is null or username ~ '^[a-zA-Z0-9_]{3,20}$')
);

create table public.locations (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  geohash text not null,
  flirt_mode boolean not null default false,
  expires_at timestamptz not null
);

create table public.parties (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_id uuid not null references public.profiles (id) on delete cascade,
  name text,
  lat double precision,
  lng double precision,
  expires_at timestamptz not null,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.party_participants (
  party_id uuid not null references public.parties (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  lamp_color text,
  lat double precision,
  lng double precision,
  joined_at timestamptz not null default now(),
  primary key (party_id, user_id)
);

create table public.party_signals (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references public.parties (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  signal_type text not null,
  created_at timestamptz not null default now()
);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null,
  context text,
  created_at timestamptz not null default now()
);

create table public.shop_products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  image_key text not null,
  asin text,
  marketplace text not null default 'com',
  search_url text not null,
  sort_order int not null default 0
);

alter table public.profiles enable row level security;
alter table public.locations enable row level security;
alter table public.parties enable row level security;
alter table public.party_participants enable row level security;
alter table public.party_signals enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.shop_products enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

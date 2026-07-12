create table if not exists user_events (
  id uuid primary key default gen_random_uuid(),
  anonymous_user_id text not null,
  user_id text null,
  event_type text not null,
  product_id text null,
  offer_id text null,
  platform text null,
  category text null,
  brand text null,
  search_query text null,
  price numeric null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists user_events_anonymous_user_id_idx on user_events (anonymous_user_id);
create index if not exists user_events_user_id_idx on user_events (user_id);
create index if not exists user_events_event_type_idx on user_events (event_type);
create index if not exists user_events_created_at_idx on user_events (created_at desc);
create index if not exists user_events_product_id_idx on user_events (product_id);

create table if not exists products (
  id text primary key,
  name text not null,
  slug text not null unique,
  brand text null,
  image_url text null,
  category text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists offers (
  id text primary key,
  product_id text not null references products(id) on delete cascade,
  platform text not null,
  shop_id text null,
  item_id text null,
  seller_name text null,
  price numeric null,
  original_price numeric null,
  currency text not null default 'THB',
  availability text null,
  product_url text not null,
  affiliate_url text null,
  last_checked_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists offers_product_id_idx on offers (product_id);
create index if not exists offers_platform_idx on offers (platform);
create index if not exists offers_shopee_ids_idx on offers (shop_id, item_id);
create index if not exists offers_last_checked_at_idx on offers (last_checked_at desc);

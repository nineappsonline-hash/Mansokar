-- Admin-maintained counted inventory. Quantity is NULL until verified.
-- Never seed invented stock and do not affect checkout until reservation is implemented.
create table if not exists public.product_inventory (
  product_id text primary key references public.products(id) on delete cascade,
  quantity integer check (quantity is null or quantity >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.product_inventory enable row level security;
revoke all on public.product_inventory from public, anon, authenticated;
grant select, insert, update, delete on public.product_inventory to service_role;
create index if not exists product_inventory_low_stock_idx on public.product_inventory (quantity) where quantity is not null;
comment on table public.product_inventory is 'Admin-entered counted stock, nullable until physical quantity is verified. Not yet used for checkout reservation.';

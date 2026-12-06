-- NUVORA database schema (Neon Postgres). Already applied to the Neon project "nuvora".
-- Access model: Neon Auth issues a JWT, the Neon Data API forwards it, and Row Level Security
-- limits every table to the signed-in user's own shop. The browser never holds a database password.

create or replace function public.uid() returns text language sql stable as
$$ select nullif(current_setting('request.jwt.claims', true)::json->>'sub','') $$;

create table stores (id uuid primary key default gen_random_uuid(), owner_id text not null default public.uid(), name text not null default 'My shop', currency text not null default 'JOD', is_demo boolean not null default false, created_at timestamptz not null default now());
create unique index stores_one_per_owner on stores(owner_id);
create table products (id uuid primary key default gen_random_uuid(), store_id uuid not null references stores(id) on delete cascade, sku text, name text not null, category text, price numeric(12,2) not null default 0, cost numeric(12,2) not null default 0, stock integer not null default 0, low_stock_threshold integer not null default 5, is_draft boolean not null default false, created_at timestamptz not null default now());
create table customers (id uuid primary key default gen_random_uuid(), store_id uuid not null references stores(id) on delete cascade, name text not null, email text, created_at timestamptz not null default now());
create table orders (id uuid primary key default gen_random_uuid(), store_id uuid not null references stores(id) on delete cascade, customer_id uuid references customers(id) on delete set null, channel text, device text, region text, total numeric(12,2) not null default 0, refunded boolean not null default false, ordered_at timestamptz not null default now());
create table order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references orders(id) on delete cascade, product_id uuid references products(id) on delete set null, quantity integer not null default 1, unit_price numeric(12,2) not null default 0);
create table expenses (id uuid primary key default gen_random_uuid(), store_id uuid not null references stores(id) on delete cascade, spent_on date not null default current_date, vendor text, category text, method text, amount numeric(12,2) not null default 0, status text not null default 'paid', created_at timestamptz not null default now());
create table monthly_goals (store_id uuid not null references stores(id) on delete cascade, month date not null, revenue_target numeric(12,2) not null default 0, expense_budget numeric(12,2) not null default 0, primary key (store_id, month));
create table daily_traffic (store_id uuid not null references stores(id) on delete cascade, day date not null, visitors integer not null default 0, product_views integer not null default 0, added_to_cart integer not null default 0, checkouts integer not null default 0, primary key (store_id, day));

alter table stores enable row level security;  alter table products enable row level security;
alter table customers enable row level security; alter table orders enable row level security;
alter table order_items enable row level security; alter table expenses enable row level security;
alter table monthly_goals enable row level security; alter table daily_traffic enable row level security;

create policy stores_own on stores for all to authenticated using (owner_id = (select public.uid())) with check (owner_id = (select public.uid()));
-- every other table: rows belong to a store the user owns (stores itself is already filtered by RLS)
create policy products_own on products for all to authenticated using (store_id in (select id from stores)) with check (store_id in (select id from stores));
create policy customers_own on customers for all to authenticated using (store_id in (select id from stores)) with check (store_id in (select id from stores));
create policy orders_own on orders for all to authenticated using (store_id in (select id from stores)) with check (store_id in (select id from stores));
create policy order_items_own on order_items for all to authenticated using (order_id in (select id from orders)) with check (order_id in (select id from orders));
create policy expenses_own on expenses for all to authenticated using (store_id in (select id from stores)) with check (store_id in (select id from stores));
create policy goals_own on monthly_goals for all to authenticated using (store_id in (select id from stores)) with check (store_id in (select id from stores));
create policy traffic_own on daily_traffic for all to authenticated using (store_id in (select id from stores)) with check (store_id in (select id from stores));
grant select, insert, update, delete on stores, products, customers, orders, order_items, expenses, monthly_goals, daily_traffic to authenticated;
grant execute on function public.uid() to authenticated;
-- public.seed_demo_data() (security invoker) fills the caller's own shop with clearly labelled demo data (stores.is_demo = true).

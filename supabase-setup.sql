-- Perfume by Minina: схема каталога и правила доступа.
-- ПЕРЕД ВЫПОЛНЕНИЕМ замените каждый 00000000-0000-0000-0000-000000000000
-- на User UID администратора из Supabase Authentication -> Users.
-- Не запускайте SQL с нулевым UUID: тогда админ-панель не получит права записи.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  description text not null default '',
  price_per_ml numeric(12,2) not null default 0,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists products_sort_order_idx on public.products(sort_order, name);
create index if not exists product_images_product_order_idx on public.product_images(product_id, sort_order);

alter table public.products enable row level security;
alter table public.product_images enable row level security;

drop policy if exists "Public can read active Minina products" on public.products;
create policy "Public can read active Minina products"
on public.products for select to anon, authenticated
using (is_active = true);

drop policy if exists "Minina admin can manage products" on public.products;
create policy "Minina admin can manage products"
on public.products for all to authenticated
using (auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid)
with check (auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid);

drop policy if exists "Public can read images of active Minina products" on public.product_images;
create policy "Public can read images of active Minina products"
on public.product_images for select to anon, authenticated
using (
  exists (
    select 1 from public.products p
    where p.id = product_images.product_id and p.is_active = true
  )
);

drop policy if exists "Minina admin can manage product images" on public.product_images;
create policy "Minina admin can manage product images"
on public.product_images for all to authenticated
using (auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid)
with check (auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid);

grant select on public.products, public.product_images to anon, authenticated;
grant insert, update, delete on public.products, public.product_images to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read Minina product photos" on storage.objects;
create policy "Public can read Minina product photos"
on storage.objects for select to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "Minina admin can upload update and delete product photos" on storage.objects;
create policy "Minina admin can upload update and delete product photos"
on storage.objects for all to authenticated
using (
  bucket_id = 'product-images'
  and auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid
)
with check (
  bucket_id = 'product-images'
  and auth.uid() = '00000000-0000-0000-0000-000000000000'::uuid
);

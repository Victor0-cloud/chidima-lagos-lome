-- Ride Chidima ad slot bookings (v1: image URL / link only).
-- Run once in the Supabase SQL editor (or `supabase db push`). Idempotent where practical.
-- No service_role key is needed anywhere: the public form uses the anon/publishable key,
-- the admin page signs in as wordsay37@gmail.com and is authorised by RLS on its JWT email.

create extension if not exists pgcrypto;

create table if not exists public.ad_bookings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  advertiser_name text not null,
  email text not null,
  phone text,
  ad_type text not null,
  image_url text not null,
  link_url text,
  start_date date not null,
  end_date date not null,
  city text not null default 'all',
  price numeric(10, 2),
  status text not null default 'pending',
  paid boolean not null default false,
  notes text,
  constraint ad_bookings_ad_type_chk check (ad_type in ('billboard', 'building_banner', 'car_decal')),
  constraint ad_bookings_status_chk check (status in ('pending', 'approved', 'rejected', 'paid')),
  constraint ad_bookings_name_len check (char_length(btrim(advertiser_name)) between 2 and 80),
  constraint ad_bookings_email_fmt check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  constraint ad_bookings_phone_len check (phone is null or char_length(phone) <= 32),
  -- https only: the game loads images with crossOrigin=anonymous and rejects anything else.
  constraint ad_bookings_image_url_fmt check (char_length(image_url) <= 300 and image_url ~* '^https://'),
  constraint ad_bookings_link_url_fmt check (link_url is null or (char_length(link_url) <= 300 and link_url ~* '^https://')),
  constraint ad_bookings_dates_chk check (end_date >= start_date and end_date <= start_date + 366),
  -- Same city ids as src/ads/manifest.ts AD_CITIES, plus 'all' (whole route).
  constraint ad_bookings_city_chk check (city in ('all', 'lagos', 'seme', 'cotonou', 'lome', 'ouagadougou', 'accra',
    'abidjan', 'monrovia', 'conakry', 'bamako', 'banjul', 'dakar')),
  constraint ad_bookings_price_chk check (price is null or (price >= 0 and price < 100000)),
  constraint ad_bookings_notes_len check (notes is null or char_length(notes) <= 1000)
);

create index if not exists ad_bookings_status_idx on public.ad_bookings (status, paid, start_date, end_date);
create index if not exists ad_bookings_created_idx on public.ad_bookings (created_at desc);

alter table public.ad_bookings enable row level security;

-- Admin = the signed-in user whose JWT email is wordsay37@gmail.com.
create or replace function public.is_ad_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(lower(auth.jwt() ->> 'email') = 'wordsay37@gmail.com', false);
$$;

-- Table privileges (RLS still filters rows).
revoke all on public.ad_bookings from anon, authenticated;
grant insert on public.ad_bookings to anon, authenticated;
grant select, update on public.ad_bookings to authenticated;

drop policy if exists "public can submit pending bookings" on public.ad_bookings;
create policy "public can submit pending bookings"
  on public.ad_bookings for insert
  to anon, authenticated
  with check (status = 'pending' and paid = false and price is null and start_date >= current_date - 1);

drop policy if exists "admin can read bookings" on public.ad_bookings;
create policy "admin can read bookings"
  on public.ad_bookings for select
  to authenticated
  using ((select public.is_ad_admin()));

drop policy if exists "admin can update bookings" on public.ad_bookings;
create policy "admin can update bookings"
  on public.ad_bookings for update
  to authenticated
  using ((select public.is_ad_admin()))
  with check ((select public.is_ad_admin()));

-- Live feed for the game: only safe columns, only approved/paid + paid flag + in date.
-- Security definer so anon can read it without any SELECT right on the table.
create or replace function public.live_ads()
returns table (
  id uuid,
  ad_type text,
  image_url text,
  link_url text,
  city text,
  start_date date,
  end_date date,
  advertiser_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select b.id, b.ad_type, b.image_url, b.link_url, b.city, b.start_date, b.end_date, b.advertiser_name
  from public.ad_bookings b
  where b.status in ('approved', 'paid')
    and b.paid = true
    and current_date between b.start_date and b.end_date
  order by b.start_date, b.created_at
  limit 200;
$$;

revoke all on function public.live_ads() from public;
grant execute on function public.live_ads() to anon, authenticated;
revoke all on function public.is_ad_admin() from public;
grant execute on function public.is_ad_admin() to anon, authenticated;

-- Initial schema. Run 202612130002_categories.sql next for shared categories.
begin;
create table public.shop_staff (
  user_id uuid primary key references auth.users on delete cascade,
  display_name text not null check (btrim(display_name) <> ''),
  role text not null check (role in ('owner','employee')),
  active boolean not null default true
);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  category text not null check (btrim(category) <> ''),
  price numeric(14,2) not null check (price > 0 and price <> 'NaN'),
  revision integer not null default 1,
  created_at timestamptz not null default now()
);
create table public.product_translations (
  product_id uuid references public.products,
  locale text not null,
  name text not null check (btrim(name) <> ''),
  primary key(product_id,locale)
);
create table public.price_history (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products,
  bulk numeric(14,2) not null check (bulk > 0 and bulk <> 'NaN'),
  qty numeric(14,3) check (qty > 0 and qty <> 'NaN'),
  bulk_unit text check (bulk_unit in ('kg','L','box','bag','piece')),
  rate numeric(14,2) not null check (rate > 0 and rate <> 'NaN'),
  unit text not null check (unit in ('kg','L')),
  recorded_at timestamptz not null default clock_timestamp(),
  recorded_by uuid not null,
  employee text not null,
  check ((qty is null) = (bulk_unit is null))
);
create index history_by_product on public.price_history(product_id,id desc);

alter table public.shop_staff enable row level security;
alter table public.products enable row level security;
alter table public.product_translations enable row level security;
alter table public.price_history enable row level security;
revoke all on public.shop_staff,public.products,public.product_translations,public.price_history from public,anon,authenticated;
grant select on public.shop_staff,public.products,public.product_translations,public.price_history to authenticated;
create policy own_membership on public.shop_staff for select to authenticated
  using (user_id = (select auth.uid()) and active);
-- The staff policy limits the membership check to the caller.
create policy staff_products on public.products for select to authenticated
  using (exists (select 1 from public.shop_staff));
create policy staff_names on public.product_translations for select to authenticated
  using (exists (select 1 from public.shop_staff));
create policy staff_history on public.price_history for select to authenticated
  using (exists (select 1 from public.shop_staff));

create view public.shop_catalog with (security_invoker=true) as
select p.*,
  (select jsonb_object_agg(t.locale,t.name) from public.product_translations t
   where t.product_id=p.id) translations,
  (select jsonb_agg(jsonb_build_object('bulk',h.bulk,'qty',h.qty,'bulkUnit',h.bulk_unit,
    'rate',h.rate,'unit',h.unit,'date',h.recorded_at,'employee',h.employee) order by h.id desc)
   from public.price_history h where h.product_id=p.id) history
from public.products p;
revoke all on public.shop_catalog from public,anon,authenticated;
grant select on public.shop_catalog to authenticated;

-- Only this transaction can write. Never accept identity or timestamps from clients.
create function public.save_product(product_id_input uuid, expected_revision integer, fields jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  staff_name text;
  target uuid := product_id_input;
  previous public.price_history%rowtype;
  entry public.price_history%rowtype;
  category_value text := btrim(fields->>'category');
begin
  select display_name into staff_name from public.shop_staff
    where user_id=actor and active for share;
  if not found then raise insufficient_privilege; end if;
  if coalesce(btrim(fields->>'en'),'')='' and coalesce(btrim(fields->>'ta'),'')='' then
    raise exception 'Missing product name';
  end if;
  entry.bulk := fields->>'bulk';
  entry.qty := nullif(fields->>'qty','');
  entry.bulk_unit := fields->>'bulkUnit';
  entry.rate := fields->>'rate';
  entry.unit := fields->>'unit';
  if target is null then
    insert into public.products(category,price) values(category_value,entry.rate) returning id into target;
  else
    update public.products set category=category_value,price=entry.rate,revision=revision+1
      where id=target and revision=expected_revision;
    if not found then raise exception 'Product changed' using errcode='P0002'; end if;
    select * into previous from public.price_history where product_id=target order by id desc limit 1;
  end if;
  delete from public.product_translations where product_id=target and locale in ('en','ta');
  insert into public.product_translations(product_id,locale,name)
    select target,lang,btrim(fields->>lang) from unnest(array['en','ta']) lang
    where btrim(fields->>lang)<>'';
  if (entry.bulk,entry.qty,entry.bulk_unit,entry.rate,entry.unit) is distinct from
     (previous.bulk,previous.qty,previous.bulk_unit,previous.rate,previous.unit)
     or previous.id is null then
    insert into public.price_history(product_id,bulk,qty,bulk_unit,rate,unit,recorded_by,employee)
    values(target,entry.bulk,entry.qty,entry.bulk_unit,entry.rate,entry.unit,actor,staff_name);
  end if;
  return (select to_jsonb(c) from public.shop_catalog c where c.id=target);
end;
$$;
revoke all on function public.save_product(uuid,integer,jsonb) from public,anon;
grant execute on function public.save_product(uuid,integer,jsonb) to authenticated;
commit;

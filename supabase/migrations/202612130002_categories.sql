-- Run once after 001. This step is additive. 003 migrates existing products.
begin;
create table public.categories (
  id uuid primary key default gen_random_uuid()
);
create table public.category_translations (
  category_id uuid references public.categories on delete cascade,
  locale text not null check (locale <> ''),
  name text not null check (name <> '' and name = btrim(name)),
  primary key (category_id,locale)
);
create unique index category_name_by_locale on public.category_translations(locale,lower(name));

create table public.measurement_units (
  code text primary key check (btrim(code) <> ''),
  selling_allowed boolean not null default false
);
insert into public.measurement_units(code,selling_allowed) values
  ('kg',true),('L',true),('bag',false),('box',false),('piece',false);

alter table public.categories enable row level security;
alter table public.category_translations enable row level security;
alter table public.measurement_units enable row level security;
revoke all on public.categories, public.category_translations, public.measurement_units from public,anon,authenticated;
grant select on public.categories, public.category_translations, public.measurement_units to authenticated;
-- own_membership from 001 restricts shop_staff to the caller's active record.
create policy staff_categories on public.categories for select to authenticated
  using (exists (select 1 from public.shop_staff));
create policy staff_category_names on public.category_translations for select to authenticated
  using (exists (select 1 from public.shop_staff));
create policy staff_units on public.measurement_units for select to authenticated
  using (exists (select 1 from public.shop_staff));

create view public.shop_categories with (security_invoker=true) as
select category_id as id, jsonb_object_agg(locale,name) as translations
from public.category_translations group by category_id;
revoke all on public.shop_categories from public,anon,authenticated;
grant select on public.shop_categories to authenticated;

-- Internal helper. A product edit may supply a missing translation but cannot
-- rename a shared category or silently merge two existing categories.
create function public.resolve_shop_category(en_name text, ta_name text)
returns uuid language plpgsql set search_path='' as $$
declare
  en text := nullif(btrim(en_name),'');
  ta text := nullif(btrim(ta_name),'');
  chosen uuid;
begin
  if en is null and ta is null then raise sqlstate 'PT400' using message='A category is required.'; end if;
  select category_id into chosen from public.category_translations
    where (locale='en' and lower(name)=lower(en)) or (locale='ta' and lower(name)=lower(ta))
    limit 1;
  if chosen is null then
    insert into public.categories default values returning id into chosen;
  end if;
  insert into public.category_translations(category_id,locale,name)
    select chosen,lang,label from (values ('en',en),('ta',ta)) as names(lang,label)
    where label is not null
    on conflict (category_id,locale) do nothing;
  if exists (select from public.category_translations where category_id=chosen and
      ((locale='en' and lower(name)<>lower(en)) or (locale='ta' and lower(name)<>lower(ta)))) then
    raise sqlstate 'PT422' using message='These category names do not match the existing translations.';
  end if;
  return chosen;
exception when unique_violation then
  raise sqlstate 'PT422' using message='This category already exists. Select the existing category.';
end;
$$;
revoke all on function public.resolve_shop_category(text,text) from public,anon,authenticated;
commit;

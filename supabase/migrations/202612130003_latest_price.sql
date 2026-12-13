-- Run once after 002. Switch to the matching frontend after committing.
begin;
lock table public.products, public.price_history in share row exclusive mode;
drop view public.shop_catalog;

-- Resolve legacy category labels without creating duplicate case variants.
alter table public.products add column category_id uuid references public.categories;
do $$
declare
  label text;
  chosen uuid;
begin
  for label in select distinct on (lower(btrim(category))) btrim(category)
    from public.products order by lower(btrim(category)),created_at,id
  loop
    -- Reuse the bilingual labels already supplied with the original app.
    select public.resolve_shop_category(en,ta) into chosen from (values
      ('Grains','தானியங்கள்'),('Oils','எண்ணெய்கள்'),('Pulses','பருப்பு வகைகள்'),
      ('Flours','மாவு வகைகள்'),('Dairy','பால் பொருட்கள்'),('Vegetables','காய்கறிகள்')
    ) known(en,ta) where lower(en)=lower(label) or ta=label;
    if not found then
      chosen := case when label collate "C" ~ '[஀-௿]' then public.resolve_shop_category(null,label)
                     else public.resolve_shop_category(label,null) end;
    end if;
    update public.products set category_id=chosen where lower(btrim(category))=lower(label);
  end loop;
end $$;
alter table public.products alter column category_id set not null, drop column category;
alter table public.products rename column price to current_selling_price;
alter table public.products
  add column is_active boolean not null default true,
  add column created_by uuid references public.shop_staff(user_id),
  add column updated_by uuid references public.shop_staff(user_id),
  add column updated_at timestamptz;
create index products_by_category on public.products(category_id);
create index products_catalog_order on public.products(is_active,created_at desc,id);
create index products_creator on public.products(created_by);
create index products_editor on public.products(updated_by);

alter table public.price_history rename column bulk to bulk_purchase_price;
alter table public.price_history rename column qty to bulk_quantity;
alter table public.price_history rename column bulk_unit to bulk_quantity_unit;
alter table public.price_history rename column rate to selling_price;
alter table public.price_history rename column unit to selling_unit;
alter table public.price_history rename column recorded_by to employee_id;
-- Refuse to lose attribution if a staff account was deleted before this upgrade.
do $$
begin
  if exists(select from public.price_history h left join public.shop_staff s
            on s.user_id=h.employee_id where s.user_id is null) then
    raise exception 'History references missing staff. Restore the staff records before rerunning 003.';
  end if;
end $$;
alter table public.price_history
  add foreign key(employee_id) references public.shop_staff(user_id) on delete restrict,
  drop column employee,
  drop constraint price_history_bulk_unit_check,
  drop constraint price_history_unit_check,
  add foreign key(bulk_quantity_unit) references public.measurement_units(code),
  add foreign key(selling_unit) references public.measurement_units(code);
create index history_by_employee on public.price_history(employee_id);
create index history_selling_unit on public.price_history(selling_unit);
create index history_bulk_unit on public.price_history(bulk_quantity_unit);

-- Even privileged inserts must use a selling unit, independent of bulk quantity.
create function public.check_selling_unit() returns trigger language plpgsql set search_path='' as $$
begin
  if not exists(select from public.measurement_units where code=new.selling_unit and selling_allowed) then
    raise check_violation using message='Invalid selling unit';
  end if;
  return new;
end;
$$;
revoke all on function public.check_selling_unit() from public,anon,authenticated;
create trigger check_selling_unit before insert or update of selling_unit on public.price_history
  for each row execute function public.check_selling_unit();

-- Old metadata-only edits have no recorded author. Use known price events.
update public.products p set
  created_by=(select employee_id from public.price_history where product_id=p.id order by id limit 1),
  (updated_by,updated_at)=(select employee_id,recorded_at from public.price_history
                           where product_id=p.id order by id desc limit 1);
update public.products set updated_at=created_at where updated_at is null;
alter table public.products alter column updated_at set default now(),alter column updated_at set not null;

-- The existing history_by_product(product_id,id desc) index serves latest and history reads.
create view public.shop_catalog with (security_invoker=true) as
select p.id,p.current_selling_price,p.revision,p.created_at,p.is_active,p.category_id,
  c.translations as category,
  (select jsonb_object_agg(t.locale,t.name) from public.product_translations t
   where t.product_id=p.id) translations,
  h.selling_unit,
  case when h.id is not null then jsonb_build_object(
    'bulk',h.bulk_purchase_price,'qty',h.bulk_quantity,'bulkUnit',h.bulk_quantity_unit,
    'rate',p.current_selling_price,'unit',h.selling_unit,'date',h.recorded_at
  ) end as latest
from public.products p join public.shop_categories c on c.id=p.category_id
left join lateral (
  select id,bulk_purchase_price,bulk_quantity,bulk_quantity_unit,selling_unit,recorded_at
  from public.price_history where product_id=p.id order by id desc limit 1
) h on true;
revoke all on public.shop_catalog from public,anon,authenticated;
grant select on public.shop_catalog to authenticated;

-- Count matching IDs and page before building translated summaries. The
-- optional unit predicate only needs a single indexed history lookup per product.
create function public.search_products(
  search_text text, category_filter uuid, unit_filter text, active_filter boolean,
  page_start integer default 0, page_size integer default 5
) returns jsonb language sql stable security invoker set search_path='' as $$
  with matches as materialized (
    select p.id,p.created_at from public.products p
    where p.is_active=active_filter
      and (category_filter is null or p.category_id=category_filter)
      and (unit_filter is null or unit_filter=(
        select h.selling_unit from public.price_history h
        where h.product_id=p.id order by h.id desc limit 1))
      and (search_text='' or exists (
        select from public.product_translations n where n.product_id=p.id
        and strpos(lower(n.name),lower(search_text))>0))
  ), page as materialized (
    select id,created_at from matches order by created_at desc,id
    limit greatest(1,least(page_size,100)) offset greatest(0,page_start)
  )
  select jsonb_build_object(
    'total',(select count(*) from matches),
    'rows',coalesce((select jsonb_agg(to_jsonb(c) order by page.created_at desc,page.id)
                     from page join public.shop_catalog c on c.id=page.id),'[]'::jsonb)
  );
$$;

-- Staff RLS exposes only one's own profile. Authorize the caller explicitly
-- before resolving other staff names, including former employees.
create function public.product_history(target_id uuid,before_id bigint default null)
returns table(id bigint,bulk numeric,qty numeric,"bulkUnit" text,rate numeric,unit text,
              date timestamptz,employee text)
language sql stable security definer set search_path='' as $$
  select h.id,h.bulk_purchase_price,h.bulk_quantity,h.bulk_quantity_unit,
         h.selling_price,h.selling_unit,h.recorded_at,s.display_name
  from public.price_history h join public.shop_staff s on s.user_id=h.employee_id
  where h.product_id=target_id and (before_id is null or h.id<before_id)
    and exists(select from public.shop_staff where user_id=auth.uid() and active)
  order by h.id desc limit 200;
$$;

create or replace function public.save_product(product_id_input uuid, expected_revision integer, fields jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  target uuid := product_id_input;
  previous public.price_history%rowtype;
  entry public.price_history%rowtype;
  chosen_category uuid;
  product_revision integer;
begin
  perform 1 from public.shop_staff where user_id=actor and active for share;
  if not found then raise insufficient_privilege; end if;
  if target is not null then
    select revision into product_revision from public.products where id=target for update;
    if not found then raise sqlstate 'PT404' using message='This product no longer exists.'; end if;
    if expected_revision is distinct from product_revision then
      raise sqlstate 'PT409' using
        message='This product was updated after you opened it. Your changes were not saved.',
        detail='product_revision_conflict',
        hint='Load the latest version and review the changes before saving again.';
    end if;
  end if;
  if coalesce(btrim(fields->>'en'),'')='' and coalesce(btrim(fields->>'ta'),'')='' then
    raise exception 'Missing product name';
  end if;
  chosen_category:=public.resolve_shop_category(fields->>'category',fields->>'categoryTa');
  entry.bulk_purchase_price:=fields->>'bulk';
  entry.bulk_quantity:=nullif(fields->>'qty','');
  entry.bulk_quantity_unit:=fields->>'bulkUnit';
  entry.selling_price:=fields->>'rate';
  entry.selling_unit:=fields->>'unit';

  if target is null then
    insert into public.products(category_id,current_selling_price,created_by,updated_by)
      values(chosen_category,entry.selling_price,actor,actor) returning id into target;
  else
    update public.products set category_id=chosen_category,current_selling_price=entry.selling_price,
      revision=revision+1, updated_by=actor,updated_at=clock_timestamp(),
      is_active=coalesce((fields->>'active')::boolean,is_active)
      where id=target;
    select * into previous from public.price_history where product_id=target order by id desc limit 1;
  end if;
  delete from public.product_translations where product_id=target and locale in ('en','ta');
  insert into public.product_translations(product_id,locale,name)
    select target,lang,btrim(fields->>lang) from unnest(array['en','ta']) lang
    where btrim(fields->>lang)<>'';
  if (entry.bulk_purchase_price,entry.bulk_quantity,entry.bulk_quantity_unit,entry.selling_price,entry.selling_unit)
     is distinct from
     (previous.bulk_purchase_price,previous.bulk_quantity,previous.bulk_quantity_unit,previous.selling_price,previous.selling_unit)
     or previous.id is null then
    insert into public.price_history(product_id,bulk_purchase_price,bulk_quantity,bulk_quantity_unit,
                                     selling_price,selling_unit,employee_id)
    values(target,entry.bulk_purchase_price,entry.bulk_quantity,entry.bulk_quantity_unit,
           entry.selling_price,entry.selling_unit,actor);
  end if;
  return (select to_jsonb(c) from public.shop_catalog c where c.id=target);
end;
$$;
revoke all on function public.search_products(text,uuid,text,boolean,integer,integer),public.product_history(uuid,bigint),
  public.save_product(uuid,integer,jsonb) from public,anon;
grant execute on function public.search_products(text,uuid,text,boolean,integer,integer),public.product_history(uuid,bigint),
  public.save_product(uuid,integer,jsonb) to authenticated;
commit;

-- Apply once after 003. Keep existing category IDs and custom translations.
begin;
do $$
declare
  item record;
begin
  for item in select * from (values
    ('Grains','தானியங்கள்'),('Oils','எண்ணெய்கள்'),('Pulses','பருப்பு வகைகள்'),
    ('Flours','மாவு வகைகள்'),('Dairy','பால் பொருட்கள்'),('Vegetables','காய்கறிகள்')
  ) as defaults(en,ta) loop
    begin
      perform public.resolve_shop_category(item.en,item.ta);
    exception when sqlstate 'PT422' then
      raise notice 'Preserving existing category translation for %',item.en;
    end;
  end loop;
end $$;

create unique index measurement_units_unique_name on public.measurement_units(lower(code));
insert into public.measurement_units(code,selling_allowed)
values ('g',true),('mL',true),('packet',true)
on conflict (lower(code)) do nothing;

-- Register custom units in the product transaction. A bulk-only unit becomes
-- available for selling only when explicitly entered as a custom selling unit.
create function public.resolve_shop_unit(label text, for_sale boolean)
returns text language plpgsql set search_path='' as $$
declare
  cleaned text := btrim(label);
  canonical text;
begin
  if cleaned is null or length(cleaned) not between 1 and 24
     or cleaned ~ '[[:cntrl:]/]' or lower(cleaned)='other' then
    raise sqlstate 'PT400' using message='Enter a valid unit.',detail='invalid_unit';
  end if;
  insert into public.measurement_units(code,selling_allowed) values(cleaned,for_sale)
  on conflict (lower(code)) do update
    set selling_allowed=measurement_units.selling_allowed or excluded.selling_allowed
  returning code into canonical;
  return canonical;
end;
$$;
revoke all on function public.resolve_shop_unit(text,boolean) from public,anon,authenticated;

-- Retain the tested revision, audit, and history logic from 003 as an internal function.
alter function public.save_product(uuid,integer,jsonb) rename to save_product_record;
revoke all on function public.save_product_record(uuid,integer,jsonb) from public,anon,authenticated;
create function public.save_product(product_id_input uuid, expected_revision integer, fields jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  saved jsonb;
  canonical text;
begin
  perform 1 from public.shop_staff where user_id=auth.uid() and active for share;
  if not found then raise insufficient_privilege; end if;
  if fields->>'customUnit'='true' then
    canonical:=public.resolve_shop_unit(fields->>'unit',true);
    fields:=jsonb_set(fields,'{unit}',to_jsonb(canonical));
  end if;
  if nullif(fields->>'qty','') is null then
    fields:=fields-'bulkUnit';
  elsif fields->>'customBulkUnit'='true' then
    canonical:=public.resolve_shop_unit(fields->>'bulkUnit',false);
    fields:=jsonb_set(fields,'{bulkUnit}',to_jsonb(canonical));
  end if;
  saved:=public.save_product_record(product_id_input,expected_revision,fields);
  if product_id_input is null and (fields->>'active')::boolean=false then
    update public.products set is_active=false where id=(saved->>'id')::uuid;
    saved:=jsonb_set(saved,'{is_active}','false'::jsonb);
  end if;
  return saved;
end;
$$;
revoke all on function public.save_product(uuid,integer,jsonb) from public,anon;
grant execute on function public.save_product(uuid,integer,jsonb) to authenticated;
commit;

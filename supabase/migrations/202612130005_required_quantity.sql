-- Apply after 004. Preserve old price records with an unknown quantity.
begin;
alter table public.price_history add constraint bulk_quantity_required
  check (bulk_quantity is not null) not valid;

create or replace function public.save_product(product_id_input uuid, expected_revision integer, fields jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  saved jsonb;
  canonical text;
begin
  perform 1 from public.shop_staff where user_id=auth.uid() and active for share;
  if not found then raise insufficient_privilege; end if;
  -- Validate even for a metadata-only edit of a legacy product.
  if coalesce(fields->>'qty','') !~ '^[0-9]{0,11}([.][0-9]{1,3})?$'
     or coalesce(fields->>'qty','') !~ '[1-9]' then
    raise sqlstate 'PT400' using message='A positive bulk quantity is required.',detail='invalid_quantity';
  end if;
  if fields->>'customUnit'='true' then
    canonical:=public.resolve_shop_unit(fields->>'unit',true);
    fields:=jsonb_set(fields,'{unit}',to_jsonb(canonical));
  end if;
  if fields->>'customBulkUnit'='true' then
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

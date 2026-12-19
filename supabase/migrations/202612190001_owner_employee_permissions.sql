-- Restrict product writes to owners. Both active roles keep read access through
-- the existing RLS policies, catalog view, search function, and history RPC.
begin;

create or replace function public.save_product(
  product_id_input uuid,
  expected_revision integer,
  fields jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  staff_role text;
  saved jsonb;
  canonical text;
begin
  select role into staff_role
  from public.shop_staff
  where user_id = (select auth.uid()) and active
  for share;

  if not found then
    raise insufficient_privilege using message = 'An active shop account is required.';
  end if;
  if staff_role <> 'owner' then
    raise insufficient_privilege using message = 'Only owners can manage products.';
  end if;

  -- Validate even for a metadata-only edit of a legacy product.
  if coalesce(fields->>'qty', '') !~ '^[0-9]{0,11}([.][0-9]{1,3})?$'
     or coalesce(fields->>'qty', '') !~ '[1-9]' then
    raise sqlstate 'PT400' using
      message = 'A positive bulk quantity is required.',
      detail = 'invalid_quantity';
  end if;

  if fields->>'customUnit' = 'true' then
    canonical := public.resolve_shop_unit(fields->>'unit', true);
    fields := jsonb_set(fields, '{unit}', to_jsonb(canonical));
  end if;
  if fields->>'customBulkUnit' = 'true' then
    canonical := public.resolve_shop_unit(fields->>'bulkUnit', false);
    fields := jsonb_set(fields, '{bulkUnit}', to_jsonb(canonical));
  end if;

  saved := public.save_product_record(product_id_input, expected_revision, fields);
  if product_id_input is null and (fields->>'active')::boolean = false then
    update public.products set is_active = false where id = (saved->>'id')::uuid;
    saved := jsonb_set(saved, '{is_active}', 'false'::jsonb);
  end if;
  return saved;
end;
$$;

revoke all on function public.save_product(uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.save_product(uuid, integer, jsonb) to authenticated;

-- The implementation function remains callable only by the owner-checked RPC.
revoke all on function public.save_product_record(uuid, integer, jsonb) from public, anon, authenticated;

commit;

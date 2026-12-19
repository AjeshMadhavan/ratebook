-- Destructive one-time reset. Run in Supabase SQL Editor after the migrations.
-- Keeps Auth users and shop_staff roles; removes products, price history,
-- custom categories, and custom units, then restores the built-in options.
begin;

do $$
begin
  if not exists (
    select 1 from public.shop_staff where role = 'owner' and active
  ) then
    raise exception 'Reset aborted: create and activate an owner account first.';
  end if;
end;
$$;

truncate table public.price_history, public.product_translations, public.products restart identity;

delete from public.categories;
delete from public.measurement_units;

insert into public.measurement_units(code, selling_allowed) values
  ('kg', true),
  ('L', true),
  ('g', true),
  ('mL', true),
  ('packet', true),
  ('bag', false),
  ('box', false),
  ('piece', false);

select public.resolve_shop_category('Grains', 'தானியங்கள்');
select public.resolve_shop_category('Oils', 'எண்ணெய்கள்');
select public.resolve_shop_category('Pulses', 'பருப்பு வகைகள்');
select public.resolve_shop_category('Flours', 'மாவு வகைகள்');
select public.resolve_shop_category('Dairy', 'பால் பொருட்கள்');
select public.resolve_shop_category('Vegetables', 'காய்கறிகள்');

commit;

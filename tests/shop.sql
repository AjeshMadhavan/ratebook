-- Run only in an empty disposable PostgreSQL database.
\set ON_ERROR_STOP on
create role authenticated;
create role anon;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as
$$select current_setting('test.uid')::uuid$$;
grant usage on schema auth to authenticated;
\ir ../supabase/migrations/202612130001_shop.sql
insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
insert into shop_staff(user_id,display_name,role) values
 ('00000000-0000-0000-0000-000000000001','Owner','owner'),
 ('00000000-0000-0000-0000-000000000002','Worker','employee');
-- Exercise the upgrade with existing products before testing new writes.
insert into products(category,price) values ('Grains',40),(' grains ',55);
-- Verify that an existing product with real history survives the upgrade.
set test.uid='00000000-0000-0000-0000-000000000001';
select save_product(null,null,'{"en":"Rice","category":"Grains","bulk":"100","unit":"kg","rate":"25"}')->>'id' as rice_id \gset
\ir ../supabase/migrations/202612130002_categories.sql
\ir ../supabase/migrations/202612130003_latest_price.sql
set role authenticated;
do $$
declare
 fields jsonb := '{"en":"Milk","ta":"பால்","category":"Dairy","bulk":"720","qty":"10","bulkUnit":"kg","unit":"L","rate":"91"}';
 saved jsonb;
 pid uuid;
 other uuid;
begin
 perform set_config('test.uid','00000000-0000-0000-0000-000000000001',true);
 assert (select current_selling_price=25 and latest->>'unit'='kg' from shop_catalog where translations->>'en'='Rice');
 assert (select count(*)=1 from categories);
 assert (select count(*)=3 and count(distinct category_id)=1 from products);
 assert (select count(*)=1 from products where created_by=auth.uid() and updated_by=auth.uid());
 assert (select count(*)=2 from measurement_units where selling_allowed);
 fields:=fields||'{"categoryTa":"பால் பொருட்கள்"}';
 saved:=save_product(null,null,fields);
 pid:=(saved->>'id')::uuid;
 assert saved->'translations'->>'ta'='பால்';
 assert not (saved ? 'history') and not (saved ? 'price');
 assert (select employee='Owner' from product_history(pid));
 perform set_config('test.uid','00000000-0000-0000-0000-000000000002',true);
 saved:=save_product(null,null,fields||'{"en":"Curd","ta":"தயிர்","category":" dairy ","rate":"60"}');
 other:=(saved->>'id')::uuid;
 assert saved->'category'->>'en'='Dairy';
 assert (select count(*)=2 and count(distinct category_id)=1 from products where id in(pid,other));
 assert (search_products('',(saved->>'category_id')::uuid,'L',true)->>'total')::integer=2;
 assert (search_products('பால்',null,null,true)->>'total')::integer=1;
 assert (search_products('%',null,null,true)->>'total')::integer=0;
 assert jsonb_array_length(search_products('',null,'L',true,1,1)->'rows')=1;
 assert jsonb_array_length(search_products('',null,'L',true,2,1)->'rows')=0;
 assert (search_products('',null,'L',true,1,1)->>'total')::integer=2;
 assert search_products('',null,'L',true,1,1)->'rows'->0->'category'->>'ta'='பால் பொருட்கள்';
 assert saved->'category'->>'ta'='பால் பொருட்கள்';
 fields:=fields||'{"en":"Whole Milk"}';
 saved:=save_product(pid,1,fields);
 assert (select count(*)=1 from price_history where product_id=pid);
 saved:=save_product(pid,2,fields||'{"rate":"95"}');
 assert (select current_selling_price=95 and (latest->>'rate')::numeric=95 from shop_catalog where id=pid);
 assert (saved->'latest'->>'bulk')::numeric=720 and saved->'latest'->>'bulkUnit'='kg';
 assert (select array_agg(selling_price order by id desc)=array[95,91]::numeric[] from price_history where product_id=pid);
 assert (select employee='Worker' from product_history(pid) order by id desc limit 1);
 begin perform save_product(pid,2,fields||'{"category":"Stale"}'); raise exception 'Stale write allowed';
 exception when sqlstate 'PT409' then
   assert sqlerrm like '%Your changes were not saved%';
 end;
 assert not exists(select from category_translations where name='Stale');
 assert (select count(*)=2 from price_history where product_id=pid);
 begin perform save_product(gen_random_uuid(),1,fields); raise exception 'Missing product allowed';
 exception when sqlstate 'PT404' then null; end;
 begin update products set current_selling_price=1; raise exception 'Direct update allowed';
 exception when insufficient_privilege then null; end;
 begin perform save_product(pid,3,fields||'{"bulk":"-1"}'); raise exception 'Bad price allowed';
 exception when check_violation then null; end;
 assert (select revision=3 from products where id=pid);
 assert (select current_selling_price=60 from shop_catalog where id=other);
 saved:=save_product(other,1,fields||'{"en":"Curd","ta":"தயிர்","category":"Fresh","categoryTa":"","rate":"60"}');
 assert saved->'category'->>'en'='Fresh' and (select count(*)=1 from price_history where product_id=other);
 assert (select category->>'en'='Dairy' and current_selling_price=95 from shop_catalog where id=pid);
 assert (select created_by<>updated_by and updated_by=auth.uid() and updated_at>=created_at from products where id=pid);
 assert (select count(*)=1 from product_history(pid,(select max(id) from price_history where product_id=pid)));
 assert (select count(*)=1 from product_history(pid) where employee='Owner');
 begin perform save_product(pid,3,fields||'{"unit":"bag"}'); raise exception 'Bad selling unit allowed';
 exception when check_violation then null; end;
 begin perform save_product(pid,3,fields||'{"categoryTa":"Other"}'); raise exception 'Conflicting translations allowed';
 exception when sqlstate 'PT422' then null; end;
 saved:=save_product(pid,3,fields||'{"rate":"95","active":false}');
 assert (search_products('milk',null,null,true)->>'total')::integer=0;
 assert (search_products('milk',null,null,false)->>'total')::integer=1;
 saved:=save_product(pid,4,fields||'{"rate":"95","active":true}');
 assert (select count(*)=2 from product_history(pid));
 assert (search_products('milk',null,'L',true)->>'total')::integer=1;
 assert not has_function_privilege('authenticated','public.resolve_shop_category(text,text)','execute');
 perform set_config('test.uid','00000000-0000-0000-0000-000000000003',true);
 assert not exists(select from categories);
 assert not exists(select from shop_categories);
 assert not exists(select from measurement_units);
 assert not exists(select from product_history(pid));
 assert (search_products('',null,null,true)->>'total')::integer=0;
 assert not exists(select from shop_catalog);
 assert not exists(select from price_history);
 assert not exists(select from product_translations);
 begin perform save_product(null,null,fields); raise exception 'Outsider write allowed';
 exception when insufficient_privilege then null; end;
 assert not has_function_privilege('anon','public.save_product(uuid,integer,jsonb)','execute');
 assert not has_table_privilege('anon','public.shop_catalog','select');
end $$;

reset role;
\ir ../supabase/migrations/202612130004_product_options.sql
set role authenticated;
do $$
declare
  fields jsonb:='{"en":"Jasmine","category":"Flowers","categoryTa":"பூக்கள்","unit":"bunch","customUnit":true,"bulk":"45","rate":"8","active":false,"qty":"9","bulkUnit":"tray","customBulkUnit":true}';
  saved jsonb;
begin
  perform set_config('test.uid','00000000-0000-0000-0000-000000000001',true);
  assert (select count(*)=6 from shop_categories where translations->>'en' in ('Grains','Oils','Pulses','Flours','Dairy','Vegetables') and translations?'ta');
  assert not has_function_privilege('authenticated','public.save_product_record(uuid,integer,jsonb)','execute');
  saved:=save_product(null,null,fields);
  assert saved->>'is_active'='false' and saved->'category'->>'ta'='பூக்கள்';
  assert (select selling_allowed from measurement_units where code='bunch');
  assert (select not selling_allowed from measurement_units where code='tray');
  saved:=save_product((saved->>'id')::uuid,1,fields||'{"active":true,"unit":"BUNCH","qty":""}');
  assert saved->'latest'->>'unit'='bunch' and saved->'latest'->>'bulkUnit' is null;
  begin perform save_product(null,null,fields||'{"unit":"rollback","rate":"-1"}');
    raise exception 'Bad price accepted';
  exception when check_violation then null; end;
  assert not exists(select from measurement_units where code='rollback');
  perform set_config('test.uid','00000000-0000-0000-0000-000000000003',true);
  begin perform save_product(null,null,fields); raise exception 'Unauthorised write';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
\ir ../supabase/migrations/202612130005_required_quantity.sql
set role authenticated;
do $$
declare
  fields jsonb:='{"en":"Rice","category":"Grains","bulk":"100","unit":"kg","rate":"25","bulkUnit":"kg"}';
  target uuid;
  bad text;
begin
  perform set_config('test.uid','00000000-0000-0000-0000-000000000001',true);
  select id into strict target from shop_catalog where translations->>'en'='Rice';
  assert exists(select from price_history where product_id=target and bulk_quantity is null);
  begin
    perform save_product(null,null,fields);
    raise exception 'Missing quantity accepted';
  exception when sqlstate 'PT400' then null; end;
  foreach bad in array array['','0','-1','0.0001','NaN'] loop
    begin
      perform save_product(target,1,fields||jsonb_build_object('qty',bad));
      raise exception 'Invalid quantity accepted';
    exception when sqlstate 'PT400' then null; end;
  end loop;
  perform save_product(target,1,fields||'{"qty":"0.001"}');
  assert (select count(*)=2 from price_history where product_id=target);
  assert (select bulk_quantity=0.001 from price_history where product_id=target order by id desc limit 1);
end $$;

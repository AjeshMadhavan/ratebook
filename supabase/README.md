# Connect Ratebook to Supabase

If you have installed 001 through 003, run migrations 004, 005, and 006 in order. If 004 is installed, run 005 and 006. If 005 is installed, run only 006. Refresh the app afterward. Existing prices with unknown quantities are preserved. The next edit requires a positive bulk quantity and records it in a new history entry.

1. In [Supabase Auth settings](https://supabase.com/docs/guides/auth/general-configuration), disable **Allow new users to sign up** and anonymous sign-ins. Enable email and password login. This hosted setting is separate from the database migration.
2. In the SQL Editor, apply these files in order, skipping migrations already installed. Use PostgreSQL 15 or newer for the security invoker views.

   - [001 Initial schema](migrations/202612130001_shop.sql)
   - [002 Categories, translations and measurement units](migrations/202612130002_categories.sql)
   - [003 Product upgrade, history and catalog functions](migrations/202612130003_latest_price.sql)

   - [004 Product options](migrations/202612130004_product_options.sql)
   - [005 Required bulk quantity](migrations/202612130005_required_quantity.sql)
   - [006 Owner and employee permissions](migrations/202612190001_owner_employee_permissions.sql)

   Migration 003 renames `products.price` to `current_selling_price` and replaces the catalog view. Update the frontend and database together and refresh existing sessions. The older frontend expects the previous column and history array.

3. Create each individual account in Authentication → Users. Use the account UUID in the following SQL, choosing either `owner` or `employee`. Owners can add, edit, and archive products. Employees can view active products, selling prices, and price history, but cannot change products. Manage staff accounts in the Supabase project.

```sql
insert into public.shop_staff (user_id, display_name, role)
values ('REPLACE_WITH_AUTH_USER_UUID', 'Display name', 'owner');
```

4. Copy the root `.env.example` to `.env.local`. Fill in the project URL and `sb_publishable_…` key from the project Connect panel. Never put secret or service-role keys into the browser app. Restart Vite with `npm run dev`.
5. Test with separate owner and employee sessions. Confirm the owner can add, edit, and archive products. Confirm the employee can view product prices and history but has no Manage Products or Add Product controls. Direct calls to the write RPC are also rejected for employees. Confirm an unlisted user has no access. To revoke future database access, set the corresponding staff row's `active` to false. Already loaded data may remain visible until refresh or logout.

## Fresh start

After applying migrations 001–006, run [reset_shop_data.sql](reset_shop_data.sql) once in the Supabase SQL Editor to remove all products and price history, remove custom categories and units, and restore the built-in options. It preserves Auth users and `shop_staff` roles, and aborts if there is no active owner.

With both variables absent, development uses isolated local sample data. Production requires configuration. Sample records are never uploaded. The refresh button reloads product summaries with one latest price each. Details load the selected product’s history in descending ID order. In connected mode, `search_products` filters English and Tamil names, category ID, latest selling unit and active status in PostgreSQL. The app requests ten products per page and the RPC caps requests at 100. Category and unit choices are loaded separately. Local sample mode uses browser filtering. Table sorting applies to the rows currently loaded on the page.

## Categories and units

Migration 004 seeds Grains, Oils, Pulses, Flours, Dairy and Vegetables with English and Tamil labels. Existing custom translations are preserved. Select **Add new category** in the editor to enter one or both names. Matching names reuse a category.

The standard selling units are kg, L, g, mL and packet. Bulk purchases can also use piece, bag and box. In either unit dropdown, select **Other…** and type the desired label. Enter a positive bulk quantity with up to three decimal places for every product. Saving the product registers the new option in the same transaction. Cancelling or a failed save leaves no extra rows. A bulk-only option becomes available for selling when entered through **Other…** in the selling unit field. Use the header refresh action on other devices to load newly saved options.

## Upgrade and verification

- Migration 002 creates the category tables, translation helper and measurement unit list. Migration 003 migrates product and history rows. It maps the six built-in category names in either language to bilingual records. Custom labels keep their original language and can receive the second translation through the product form.
- The old employee name column is removed. `price_history.employee_id` retains the recorded user UUID. The history screen resolves the current staff display name, including inactive staff. Deactivate staff instead of deleting accounts referenced by history. Missing staff references block the upgrade.
- For old products, the earliest and latest price entries supply the best available creator and editor information. Older metadata-only edits cannot be reconstructed. Without entries the author IDs stay null and the timestamp defaults to the creation time.
- Owners can archive or restore products. In Manage Products, open a product, expand **Advanced**, change **Product status** and save. Use **Show archived products** to restore it. Archived products retain history and disappear from the dashboard.
- A category may have one or both names. Matching an existing name reuses that category. A conflicting translation is rejected so a product edit cannot rename a shared category.

Run this read-only check in the SQL Editor after migration 004. All four values should be true.

```sql
select
  to_regclass('public.category_translations') is not null as categories_ready,
  to_regprocedure('public.search_products(text,uuid,text,boolean,integer,integer)') is not null as paging_ready,
  to_regprocedure('public.product_history(uuid,bigint)') is not null as history_ready,
  (select count(*) from public.measurement_units where selling_allowed and code in ('kg','L','g','mL','packet')) = 5 as units_ready;
```

## Editing and conflicts

Use `save_product` for writes so the current selling price and history change in the same transaction. On an outdated revision the RPC returns `PT409` with detail `product_revision_conflict`. The form keeps the draft until the user cancels or loads the current product. Reloading replaces the draft and fetches a new revision. A missing product returns `PT404`.

## Local database tests

Run `psql -X -d DATABASE_NAME -f tests/shop.sql` from the repository root **only in a disposable PostgreSQL cluster** with permission to create roles. The script creates test roles and a mock Auth schema, applies the migration and checks permissions and data integrity. Never run this test script on Supabase.

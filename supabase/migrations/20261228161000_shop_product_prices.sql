-- Store the Amazon AU listing price shown in Lava Shop.
alter table public.shop_products
  add column if not exists price_amount numeric(10,2),
  add column if not exists price_currency text not null default 'AUD',
  add column if not exists price_display text,
  add column if not exists price_updated_at timestamptz;

update public.shop_products
set price_amount = 73.62,
    price_currency = 'AUD',
    price_display = '$73.62',
    price_updated_at = timezone('utc', now())
where asin = 'B0DMFMDWWX';

update public.shop_products
set price_amount = 66.55,
    price_currency = 'AUD',
    price_display = '$66.55',
    price_updated_at = timezone('utc', now())
where asin = 'B000Y9PMO6';

update public.shop_products
set price_amount = 35.24,
    price_currency = 'AUD',
    price_display = '$35.24',
    price_updated_at = timezone('utc', now())
where asin = 'B079P8K7Y6';

update public.shop_products
set price_amount = 68.62,
    price_currency = 'AUD',
    price_display = '$68.62',
    price_updated_at = timezone('utc', now())
where asin = 'B0DMFM6VKR';

update public.shop_products
set price_amount = 71.37,
    price_currency = 'AUD',
    price_display = '$71.37',
    price_updated_at = timezone('utc', now())
where asin = 'B0HD6CB18R';

update public.shop_products
set price_amount = 37.59,
    price_currency = 'AUD',
    price_display = '$37.59',
    price_updated_at = timezone('utc', now())
where asin = 'B08PDX4L7L';

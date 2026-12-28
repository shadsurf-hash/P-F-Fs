insert into public.shop_products (name, description, image_key, asin, marketplace, search_url, sort_order, price_amount, price_currency, price_display, price_updated_at)
values
  ('Ember Classic', 'Amber and red retro lava lamp.', 'ember', 'B0DMFMDWWX', 'com.au', 'https://www.amazon.com.au/s?k=lava+lamp+red+orange+retro', 1, 73.62, 'AUD', '$73.62', timezone('utc', now())),
  ('Violet Storm', 'Deep violet wax with a purple glow.', 'violet', 'B000Y9PMO6', 'com.au', 'https://www.amazon.com.au/s?k=lava+lamp+purple+violet', 2, 66.55, 'AUD', '$66.55', timezone('utc', now())),
  ('Nova Pink', 'Hot pink wax with a magenta glow.', 'neon', 'B079P8K7Y6', 'com.au', 'https://www.amazon.com.au/s?k=lava+lamp+pink+magenta', 3, 35.24, 'AUD', '$35.24', timezone('utc', now())),
  ('Sunrise Retro', 'Warm orange and gold lava lamp.', 'sunset', 'B0DMFM6VKR', 'com.au', 'https://www.amazon.com.au/s?k=lava+lamp+orange+gold+retro', 4, 68.62, 'AUD', '$68.62', timezone('utc', now())),
  ('Arctic LED', 'Color-shifting LED lamp.', 'ocean', 'B0HD6CB18R', 'com.au', 'https://www.amazon.com.au/s?k=led+lava+lamp+color+changing', 5, 71.37, 'AUD', '$71.37', timezone('utc', now())),
  ('Cosmic Purple', 'Purple glitter lava lamp.', 'cosmic', 'B08PDX4L7L', 'com.au', 'https://www.amazon.com.au/s?k=lava+lamp+purple+glitter', 6, 37.59, 'AUD', '$37.59', timezone('utc', now()));

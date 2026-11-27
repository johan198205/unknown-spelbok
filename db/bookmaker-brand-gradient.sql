-- Spelbolagskort: andra brandfärgen för toning när ingen bannerbild finns
alter table public.bookmakers
  add column if not exists brand_color2 text;

comment on column public.bookmakers.brand_color2 is
  'Valfri andra hex-färg. Satt = kortets bakgrund tonas från brand_color till denna, t.ex. #A95400';

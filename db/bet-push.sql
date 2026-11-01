-- =============================================================
-- SPELBOK — Push och Void som två separata rättningar
-- Kör i Supabase SQL Editor.
--
-- Båda betalar tillbaka insatsen, så result är fortfarande 'void' och
-- den genererade kolumnen payout, vyerna och statistiken påverkas inte.
-- is_push skiljer dem åt i visningen: true = Push, false = Void.
-- Kolumnen är bara meningsfull när result = 'void'.
-- =============================================================

alter table public.bets
  add column if not exists is_push boolean not null default false;

comment on column public.bets.is_push is
  'true = rättat som Push, false = Void. Gäller bara när result = ''void''; båda ger insatsen tillbaka.';

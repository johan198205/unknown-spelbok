-- =============================================================
-- SPELBOK — Migrering: avsluta konto
-- Kör i Supabase SQL Editor.
--
-- Kontot tas bort med auth.admin.deleteUser (lib/account-actions.ts).
-- Allt som hör till användaren följer med via on delete cascade, men två
-- kolumner saknade on delete och stoppade borttagningen för konton som
-- skrivit en CMS-sida eller ändrat en signalregel. De sätts nu till null,
-- så att sidan och regeln blir kvar utan författare.
-- =============================================================

alter table public.pages
  drop constraint if exists pages_author_id_fkey,
  add constraint pages_author_id_fkey
    foreign key (author_id) references public.profiles(id) on delete set null;

alter table public.signal_rules
  drop constraint if exists signal_rules_updated_by_fkey,
  add constraint signal_rules_updated_by_fkey
    foreign key (updated_by) references auth.users(id) on delete set null;

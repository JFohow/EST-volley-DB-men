-- Removes the denormalized appearances.last_name copy and its triggers.
-- Names are read from players (last_name, or previous_last_name by match date) instead.
-- Run by hand in the Supabase SQL editor, on both the men's and women's projects.

DROP TRIGGER IF EXISTS appearances_set_last_name ON public.appearances;
DROP TRIGGER IF EXISTS players_sync_last_name_to_appearances ON public.players;

DROP FUNCTION IF EXISTS public.appearances_set_last_name();
DROP FUNCTION IF EXISTS public.players_sync_last_name_to_appearances();

ALTER TABLE public.appearances DROP COLUMN IF EXISTS last_name;

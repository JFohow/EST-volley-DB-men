-- Second position for appearances where the player played two positions in the same match.
-- Run by hand in the Supabase SQL editor, on both the men's and women's projects.

ALTER TABLE public.appearances
  ADD COLUMN IF NOT EXISTS player_position_in_match_2 TEXT;

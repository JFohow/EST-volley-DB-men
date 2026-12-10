-- appearances has four unique constraints on the same (player_id, match_id) pair, and
-- player_match_stats has two on (appearance_id, stats_version).
-- Keep appearances_player_match_key and player_match_stats_appearance_version_key; drop the rest.
-- Run by hand in the Supabase SQL editor, on both the men's and women's projects.

ALTER TABLE public.appearances DROP CONSTRAINT IF EXISTS unique_match_player;
ALTER TABLE public.appearances DROP CONSTRAINT IF EXISTS unique_player_match;
ALTER TABLE public.appearances DROP CONSTRAINT IF EXISTS unique_appearance;

ALTER TABLE public.player_match_stats DROP CONSTRAINT IF EXISTS unique_appearance_version;

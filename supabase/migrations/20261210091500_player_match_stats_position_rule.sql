-- A player_match_stats row with no set positions (set1-set6 all NULL) cannot
-- carry statistics. The only exception is manual_entry = true, which marks rows
-- where the stats were verified without knowing the set positions.
-- Rows with NULL stats_version are placeholders and are allowed to be empty.

ALTER TABLE public.player_match_stats
  ADD COLUMN IF NOT EXISTS manual_entry boolean NOT NULL DEFAULT false;

ALTER TABLE public.player_match_stats
  ADD CONSTRAINT player_match_stats_stats_need_positions CHECK (
    manual_entry
    OR set1_position IS NOT NULL
    OR set2_position IS NOT NULL
    OR set3_position IS NOT NULL
    OR set4_position IS NOT NULL
    OR set5_position IS NOT NULL
    OR set6_position IS NOT NULL
    OR (
      points IS NULL
      AND block_points IS NULL
      AND plus_minus IS NULL
      AND break_points IS NULL
      AND serve_total IS NULL
      AND serve_aces IS NULL
      AND serve_errors IS NULL
      AND reception_total IS NULL
      AND reception_errors IS NULL
      AND reception_positive_pct IS NULL
      AND reception_excellent_pct IS NULL
      AND attack_total IS NULL
      AND attack_errors IS NULL
      AND attack_blocked IS NULL
      AND attack_kills IS NULL
      AND attack_kill_pct IS NULL
      AND attack_efficiency IS NULL
      AND attack_errors_combined IS NULL
      AND reception_positive IS NULL
      AND reception_excellent IS NULL
      AND reception_negative IS NULL
      AND reception_error_pct IS NULL
      AND reception_negative_pct IS NULL
      AND reception_efficiency IS NULL
    )
  );

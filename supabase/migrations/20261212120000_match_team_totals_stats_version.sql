-- Team totals are stored per stats version (ALL or AM).
-- Existing rows are ALL. Key becomes (match_id, stats_version).

BEGIN;

ALTER TABLE public.match_team_totals
  ADD COLUMN IF NOT EXISTS stats_version text;

UPDATE public.match_team_totals
SET stats_version = 'ALL'
WHERE stats_version IS NULL;

ALTER TABLE public.match_team_totals
  ALTER COLUMN stats_version SET NOT NULL,
  ADD CONSTRAINT match_team_totals_stats_version_check
    CHECK (stats_version IN ('ALL', 'AM'));

ALTER TABLE public.match_team_totals
  DROP CONSTRAINT IF EXISTS match_team_totals_pkey;

ALTER TABLE public.match_team_totals
  ADD CONSTRAINT match_team_totals_pkey PRIMARY KEY (match_id, stats_version);

COMMIT;

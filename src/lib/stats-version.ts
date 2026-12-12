export type StatsVersion = "AM" | "ALL";

// Picks the stats row for the preferred version, falling back to the other version.
// Rows with a NULL stats_version are empty placeholders and are never returned.
export function pickStatsRow<T extends { stats_version?: string | null }>(
  rows: readonly T[] | null | undefined,
  preferred: StatsVersion,
): T | null {
  if (!rows || rows.length === 0) return null;

  const other: StatsVersion = preferred === "AM" ? "ALL" : "AM";

  return (
    rows.find((row) => row?.stats_version === preferred) ??
    rows.find((row) => row?.stats_version === other) ??
    null
  );
}

// Exact lookup only: team totals are never taken from the other stats version.
export function getByStatsVersion<T>(
  byVersion: Partial<Record<StatsVersion, T>> | null | undefined,
  version: StatsVersion,
): T | null {
  return byVersion?.[version] ?? null;
}

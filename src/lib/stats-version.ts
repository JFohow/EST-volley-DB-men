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

export type StatsScope = "official" | "all";

type ScoredMatch = { estonia_sets: number; opponent_sets: number } | null | undefined;

// Sets in the official part of a match are the sets in its score (e.g. 3-0 -> sets 1-3).
export function getOfficialSetLimit(match: ScoredMatch): number {
  const total = match ? match.estonia_sets + match.opponent_sets : 0;
  return total > 0 ? total : 5;
}

export function getPositionsInOfficialPart(
  row: { [key: string]: unknown },
  limit: number,
): string[] {
  return ["set1_position", "set2_position", "set3_position", "set4_position", "set5_position", "set6_position"]
    .slice(0, limit)
    .map((key) => row[key])
    .filter((pos): pos is string => typeof pos === "string" && pos.trim() !== "");
}

// Picks the row that counts for a scope.
// Official: only the AM row (the official part) counts, and only if it has a position inside the official part.
// All: the ALL row (full match) is preferred, falling back to AM for single-set matches. Rows with no set positions are placeholders.
export function pickStatsRowForScope<T extends { stats_version?: string | null }>(
  rows: readonly T[] | null | undefined,
  match: ScoredMatch,
  scope: StatsScope,
): T | null {
  if (!rows || rows.length === 0) return null;

  if (scope === "official") {
    const limit = getOfficialSetLimit(match);
    const am = rows.find((row) => row?.stats_version === "AM");
    return am && getPositionsInOfficialPart(am as unknown as { [key: string]: unknown }, limit).length > 0
      ? am
      : null;
  }

  const hasAnyPosition = (row: T | undefined) =>
    !!row && getPositionsInOfficialPart(row as unknown as { [key: string]: unknown }, 6).length > 0;
  const all = rows.find((row) => row?.stats_version === "ALL");
  if (hasAnyPosition(all)) return all ?? null;
  const am = rows.find((row) => row?.stats_version === "AM");
  return hasAnyPosition(am) ? (am ?? null) : null;
}

// Exact lookup only: team totals are never taken from the other stats version.
export function getByStatsVersion<T>(
  byVersion: Partial<Record<StatsVersion, T>> | null | undefined,
  version: StatsVersion,
): T | null {
  return byVersion?.[version] ?? null;
}

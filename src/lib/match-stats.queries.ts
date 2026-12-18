import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { womenSupabase } from "@/integrations/supabase/women-client";
import type { DataSource } from "@/lib/data-source";
import {
    getUnavailableStatSet,
    maskUnavailableStatValues,
    type UnavailableStatField,
} from "@/lib/match-unavailable-stats";
import type { StatsVersion } from "@/lib/stats-version";

export type MatchDetails = Awaited<
    ReturnType<
        NonNullable<ReturnType<typeof matchOptions>["queryFn"]>
    >
>;

export type PlayerMatchStats = {
    appearance_id: number;
    player_id: number;
    shirt_number: number | null;
    sets_played_all: number | null;
    on_the_bench_all: boolean;
    player_position_in_match: string | null;
    player_position_in_match_2: string | null;
    unavailableStats: UnavailableStatField[];
    players: {
        player_id: number;
        first_name: string;
        last_name: string;
        position: string | null;
        photo_url: string | null;
        previous_last_name?: string | null;
        name_changed_on?: string | null;
    };
    player_match_stats: Array<{
        points: number | null;
        block_points: number | null;
        plus_minus: number | null;
        serve_total: number | null;
        serve_aces: number | null;
        serve_errors: number | null;
        reception_total: number | null;
        reception_errors: number | null;
        reception_positive_pct: number | null;
        reception_excellent_pct: number | null;
        attack_total: number | null;
        attack_errors: number | null;
        attack_blocked: number | null;
        attack_errors_combined: number | null;
        attack_efficiency: number | null;
        attack_kills: number | null;
        attack_kill_pct: number | null;
        break_points: number | null;
        stats_version: string | null;
        set1_position: string | null;
        set2_position: string | null;
        set3_position: string | null;
        set4_position: string | null;
        set5_position: string | null;
        set6_position: string | null;
    }>;
};

export type MatchDetailsWithPlayers = {
    match: any;
    players: PlayerMatchStats[];
    teamTotalsByVersion: Partial<Record<StatsVersion, Record<string, number | null>>>;
    opponentLogoUrl: string | null;
};

const MATCH_TEAM_TOTAL_COLUMNS = [
    "points",
    "break_points",
    "plus_minus",
    "serve_total",
    "serve_errors",
    "serve_aces",
    "reception_total",
    "reception_errors",
    "reception_positive_pct",
    "reception_excellent_pct",
    "reception_positive",
    "reception_excellent",
    "attack_total",
    "attack_errors",
    "attack_blocked",
    "attack_errors_combined",
    "attack_kills",
    "attack_kill_pct",
    "attack_efficiency",
    "block_points",
].join(", ");

// Women's players may have changed last name; matches played before the change show the previous name.
export function getLastNameForMatch(
    player: { last_name: string; previous_last_name?: string | null; name_changed_on?: string | null },
    matchDate: string,
    source: DataSource,
) {
    if (source !== "women" || !player.previous_last_name || !player.name_changed_on) return player.last_name;
    return matchDate.slice(0, 10) < player.name_changed_on.slice(0, 10) ? player.previous_last_name : player.last_name;
}

export function matchOptions(matchId: number, source: DataSource = "men") {
    return queryOptions({
        queryKey: ["match-stats", source, matchId],

        queryFn: async () => {
            const db = source === "women" ? womenSupabase : supabase;
            const { data: match, error: matchError } = await db
                .from("matches")
                .select(`
          *,
          match_sets (
            *
                    ),
                    match_unavailable_stats(points_unavailable, block_points_unavailable, plus_minus_unavailable, break_points_unavailable, serve_total_unavailable, serve_aces_unavailable, serve_errors_unavailable, reception_total_unavailable, reception_errors_unavailable, reception_positive_pct_unavailable, reception_excellent_pct_unavailable, attack_total_unavailable, attack_errors_unavailable, attack_blocked_unavailable, attack_kills_unavailable)
        `)
                .eq("match_id", matchId)
                .single();

            if (matchError) {
                throw matchError;
            }

            const { data: appearances, error: appearanceError } = await db
                .from("appearances")
                .select(`
          appearance_id,
          player_id,
          shirt_number,
          sets_played_all,
          on_the_bench_all,
                    player_position_in_match,
          player_position_in_match_2,
          players (
            player_id,
            first_name,
            last_name,
            position,
            photo_url${source === "women" ? ",\n            previous_last_name,\n            name_changed_on" : ""}
          ),
                    player_match_stats (
                        points,
                        block_points,
                        plus_minus,
                        serve_total,
                        serve_aces,
                        serve_errors,
                        reception_total,
                        reception_errors,
                        reception_positive_pct,
                        reception_excellent_pct,
                        attack_total,
                        attack_errors,
                        attack_blocked,
                        attack_errors_combined,
                        attack_efficiency,
                        attack_kills,
                        attack_kill_pct,
                        break_points,
                        stats_version,
                        set1_position,
                        set2_position,
                        set3_position,
                        set4_position,
                        set5_position,
                        set6_position
                    )
        `)
                .eq("match_id", matchId);

            if (appearanceError) {
                throw appearanceError;
            }

            const { data: teamTotalRows, error: teamTotalError } = await db
                .from("match_team_totals")
                .select(`stats_version, ${MATCH_TEAM_TOTAL_COLUMNS}`)
                .eq("match_id", matchId);

            if (teamTotalError) {
                throw teamTotalError;
            }

            // A team totals row is authoritative for every column it holds, so nulls are kept.
            // Each stats version has its own row.
            const teamTotalsByVersion: Partial<Record<StatsVersion, Record<string, number | null>>> = {};
            (teamTotalRows ?? []).forEach((row) => {
                const { stats_version, ...fields } = row as unknown as {
                    stats_version: StatsVersion;
                } & Record<string, unknown>;
                const teamTotals: Record<string, number | null> = {};
                Object.entries(fields).forEach(([field, value]) => {
                    teamTotals[field] = typeof value === "number" ? value : null;
                });
                teamTotalsByVersion[stats_version] = teamTotals;
            });


            // Clubs without a flag can have a logo. The clubs table is not in the generated types yet,
            // and a lookup failure must not break the match page.
            // Only the men's database has a clubs table; the women's site shows no opponent logo.
            const clubsTable = db as unknown as {
                from: (table: string) => {
                    select: (columns: string) => {
                        eq: (column: string, value: string) => {
                            maybeSingle: () => Promise<{ data: { logo_url: string | null } | null; error: unknown }>;
                        };
                    };
                };
            };
            const clubResult = source === "men" && match.opponent
                ? await clubsTable.from("clubs").select("logo_url").eq("name", match.opponent).maybeSingle()
                : { data: null, error: null };
            const opponentLogoUrl = clubResult.error ? null : (clubResult.data?.logo_url ?? null);

            const unavailableStats = getUnavailableStatSet(match.match_unavailable_stats);
            // Shirt number first (missing last), then alphabetically by first name, so matches
            // without shirt numbers are listed by first name.
            const sortedAppearances = [...(appearances ?? [])].sort((a, b) => {
                const aShirt = a.shirt_number ?? Number.POSITIVE_INFINITY;
                const bShirt = b.shirt_number ?? Number.POSITIVE_INFINITY;
                if (aShirt !== bShirt) {
                    return aShirt - bShirt;
                }
                const byFirst = (a.players?.first_name ?? "").localeCompare(b.players?.first_name ?? "", "et");
                if (byFirst !== 0) {
                    return byFirst;
                }
                return (a.players?.last_name ?? "").localeCompare(b.players?.last_name ?? "", "et");
            });

            const playersWithMaskedStats = sortedAppearances.map((appearance) => {
                const statsRows = Array.isArray(appearance.player_match_stats)
                    ? appearance.player_match_stats
                    : appearance.player_match_stats
                        ? [appearance.player_match_stats]
                        : [];

                return {
                    ...appearance,
                    unavailableStats: [...unavailableStats],
                    player_match_stats: statsRows.map((stats) =>
                        maskUnavailableStatValues(stats, unavailableStats),
                    ),
                };
            });

            return {
                match,
                players: playersWithMaskedStats,
                teamTotalsByVersion,
                opponentLogoUrl,
            } as MatchDetailsWithPlayers;
        },
    });
}
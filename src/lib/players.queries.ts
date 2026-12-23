import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { womenSupabase } from "@/integrations/supabase/women-client";
import { getAttackErrorsCombined } from "@/lib/attack-errors";
import { getMatchStatsCoverage } from "@/lib/match-stats-coverage";
import {
    getUnavailableStatSet,
    maskUnavailableStatValues,
} from "@/lib/match-unavailable-stats";

export type PlayerListItem = {
    player_id: number;
    first_name: string;
    last_name: string;
    position: string | null;
    photo_url: string | null;
    previous_last_name: string | null;

    amAppearances: number;
    amGamesPlayed: number;
    amBench: number;

    vmAppearances: number;
    vmGamesPlayed: number;
    vmBench: number;

    mamAppearances: number;
    mamGamesPlayed: number;
    mamBench: number;

    allAppearances: number;
    allGamesPlayed: number;
    allBench: number;
};

type PlayerRow = {
    player_id: number;
    first_name: string;
    last_name: string;
    position: string | null;
    photo_url: string | null;
    previous_last_name?: string | null;
};

export type PlayersSource = "men" | "women";

type AppearanceMatchRow = {
    match_id: number;
    vm: boolean | null;
    am: boolean | null;
    mam: boolean | null;
};

type AppearanceRow = {
    player_id: number;
    sets_played_all: number | null;
    on_the_bench_all: boolean | null;
    player_match_stats:
    | {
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
        attack_kills: number | null;
        attack_kill_pct: number | null;
        attack_efficiency: number | null;
        break_points: number | null;
        set1_position: string | null;
        set2_position: string | null;
        set3_position: string | null;
        set4_position: string | null;
        set5_position: string | null;
        set6_position: string | null;
    }
    | Array<{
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
        attack_kills: number | null;
        attack_kill_pct: number | null;
        attack_efficiency: number | null;
        break_points: number | null;
        set1_position: string | null;
        set2_position: string | null;
        set3_position: string | null;
        set4_position: string | null;
        set5_position: string | null;
        set6_position: string | null;
    }>
    | null;
    matches:
    | Array<AppearanceMatchRow>
    | AppearanceMatchRow
    | null;
};

type AppearanceStatsRow = {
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
    attack_kills: number | null;
    attack_kill_pct: number | null;
    attack_efficiency: number | null;
    break_points: number | null;
    set1_position: string | null;
    set2_position: string | null;
    set3_position: string | null;
    set4_position: string | null;
    set5_position: string | null;
    set6_position: string | null;
};

function normalizeRelations<T>(value: T | T[] | null): T[] {
    if (Array.isArray(value)) {
        return value.filter((item): item is T => Boolean(item));
    }

    return value ? [value] : [];
}

function countPlayedSetsFromPositions(stats: AppearanceStatsRow): number {
    const values = [
        stats.set1_position,
        stats.set2_position,
        stats.set3_position,
        stats.set4_position,
        stats.set5_position,
        stats.set6_position,
    ];

    return values.filter((value) => typeof value === "string" && value.trim() !== "").length;
}


async function fetchPlayers(source: PlayersSource = "men"): Promise<PlayerListItem[]> {
    const db = source === "women" ? womenSupabase : supabase;
    const nameHistoryColumn = source === "women" ? ", previous_last_name" : "";

    const playersResponse = await db
        .from("players")
        .select(`
      player_id,
      first_name,
      last_name,
      position,
      photo_url${nameHistoryColumn}
    `);

    const players = playersResponse.data as PlayerRow[] | null;
    if (playersResponse.error) throw playersResponse.error;

    const apps: AppearanceRow[] = [];
    const pageSize = 1000;
    let pageStart = 0;

    while (true) {
        const { data: appsPage, error: appsError } = await db
            .from("appearances")
            .select(`
                player_id,
                sets_played_all,
                on_the_bench_all,
                player_match_stats(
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
                    attack_kills,
                    attack_kill_pct,
                    attack_efficiency,
                    break_points,
                    set1_position,
                    set2_position,
                    set3_position,
                    set4_position,
                    set5_position,
                    set6_position
                ),
                matches(
                    match_id,
                    match_date,
                    opponent,
                    competition,
                    estonia_sets,
                    opponent_sets,
                    vm,
                    am,
                    mam
                )
            `)
            .order("appearance_id", { ascending: true })
            .range(pageStart, pageStart + pageSize - 1);

        if (appsError) throw appsError;

        const pageRows = (appsPage ?? []) as AppearanceRow[];
        apps.push(...pageRows);

        if (pageRows.length < pageSize) {
            break;
        }

        pageStart += pageSize;
    }

    const stats = new Map<
        number,
        {
            amAppearances: number;
            amGamesPlayed: number;
            amBench: number;

            vmAppearances: number;
            vmGamesPlayed: number;
            vmBench: number;

            mamAppearances: number;
            mamGamesPlayed: number;
            mamBench: number;

            allAppearances: number;
            allGamesPlayed: number;
            allBench: number;
        }
    >();

    const appearancesByMatch = new Map<number, { player_match_stats: AppearanceRow["player_match_stats"] }[]>();

    (apps ?? []).forEach((a) => {
        const match = Array.isArray(a.matches)
            ? a.matches[0]
            : a.matches;

        if (!match) return;

        const matchAppearances = appearancesByMatch.get(match.match_id) ?? [];
        matchAppearances.push({ player_match_stats: a.player_match_stats });
        appearancesByMatch.set(match.match_id, matchAppearances);
    });

    (apps ?? []).forEach((a) => {
        const match = Array.isArray(a.matches)
            ? a.matches[0]
            : a.matches;
        const isAM = Boolean(match?.am);
        const isVM = Boolean(match?.vm);
        const isMAM = match?.mam === true;

        const current = stats.get(a.player_id) ?? {
            amAppearances: 0,
            amGamesPlayed: 0,
            amBench: 0,

            vmAppearances: 0,
            vmGamesPlayed: 0,
            vmBench: 0,

            mamAppearances: 0,
            mamGamesPlayed: 0,
            mamBench: 0,

            allAppearances: 0,
            allGamesPlayed: 0,
            allBench: 0,
        };

        const statsRows = normalizeRelations(a.player_match_stats);
        const setsFromPositions = statsRows.reduce(
            (maxPlayedSets, row) => Math.max(maxPlayedSets, countPlayedSetsFromPositions(row)),
            0,
        );

        const isPlayersListOnlyMatch = match
            ? getMatchStatsCoverage(appearancesByMatch.get(match.match_id) ?? []) === "playersOnly"
            : false;
        const wasPlayed = isPlayersListOnlyMatch || setsFromPositions > 0;
        const wasBench = !wasPlayed;

        // Official (AM)

        if (isAM) {
            current.amAppearances += 1;

            if (wasPlayed) {
                current.amGamesPlayed += 1;
            }

            if (wasBench) {
                current.amBench += 1;
            }
        }

        // Competitive (VM)

        if (isVM) {
            current.vmAppearances += 1;

            if (wasPlayed) {
                current.vmGamesPlayed += 1;
            }

            if (wasBench) {
                current.vmBench += 1;
            }
        }

        // Unofficial (MAM)

        if (isMAM) {
            current.mamAppearances += 1;

            if (wasPlayed) {
                current.mamGamesPlayed += 1;
            }

            if (wasBench) {
                current.mamBench += 1;
            }
        }

        // All Matches (total appearances)

        current.allAppearances += 1;

        if (wasPlayed) {
            current.allGamesPlayed += 1;
        }

        if (wasBench) {
            current.allBench += 1;
        }

        stats.set(a.player_id, current);
    });

    return (players ?? [])
        .map((p) => ({
            ...p,

            previous_last_name: p.previous_last_name ?? null,

            amAppearances:
                stats.get(p.player_id)?.amAppearances ?? 0,

            amGamesPlayed:
                stats.get(p.player_id)?.amGamesPlayed ?? 0,

            amBench:
                stats.get(p.player_id)?.amBench ?? 0,

            vmAppearances:
                stats.get(p.player_id)?.vmAppearances ?? 0,

            vmGamesPlayed:
                stats.get(p.player_id)?.vmGamesPlayed ?? 0,

            vmBench:
                stats.get(p.player_id)?.vmBench ?? 0,

            mamAppearances:
                stats.get(p.player_id)?.mamAppearances ?? 0,

            mamGamesPlayed:
                stats.get(p.player_id)?.mamGamesPlayed ?? 0,

            mamBench:
                stats.get(p.player_id)?.mamBench ?? 0,

            allAppearances:
                stats.get(p.player_id)?.allAppearances ?? 0,

            allGamesPlayed:
                stats.get(p.player_id)?.allGamesPlayed ?? 0,

            allBench:
                stats.get(p.player_id)?.allBench ?? 0,
        }))
        .sort(
            (a, b) =>
                b.amAppearances - a.amAppearances
        );
}

export const playersOptions = (source: PlayersSource = "men") =>
    queryOptions({
        queryKey: ["players", source],
        queryFn: () => fetchPlayers(source),
    });

type PositionRow = {
    position_name: string | null;
    position_name_ee: string | null;
};

export async function fetchPlayer(playerId: number, source: PlayersSource = "men") {
    const db = source === "women" ? womenSupabase : supabase;

    const { data: player, error } = await db
        .from("players")
        .select("*")
        .eq("player_id", playerId)
        .single();

    if (error) throw error;

    let positionDetails: PositionRow | null = null;

    if (player.position) {
        const normalizedPosition = player.position.trim();

        const { data: positionRow, error: positionError } = await db
            .from("positions")
            .select("position_name, position_name_ee")
            .eq("position", normalizedPosition)
            .maybeSingle();

        // Position labels are optional metadata. If lookup fails
        // (e.g. due RLS policy), keep rendering with fallback values.
        if (!positionError) {
            positionDetails = positionRow;

            if (!positionDetails && normalizedPosition !== normalizedPosition.toUpperCase()) {
                const { data: fallbackPositionRow, error: fallbackPositionError } = await db
                    .from("positions")
                    .select("position_name, position_name_ee")
                    .eq("position", normalizedPosition.toUpperCase())
                    .maybeSingle();

                if (!fallbackPositionError) {
                    positionDetails = fallbackPositionRow;
                }
            }
        }
    }

    const { data: appearances, error: appError } = await db
        .from("appearances")
        .select(`
      *,
      matches(
        match_id,
        match_date,
        opponent,
                opponent_en,
        competition,
                competition_en,
        estonia_sets,
        opponent_sets,
        vm,
        am,
        mam
        ,match_unavailable_stats(points_unavailable, block_points_unavailable, plus_minus_unavailable, break_points_unavailable, serve_total_unavailable, serve_aces_unavailable, serve_errors_unavailable, reception_total_unavailable, reception_errors_unavailable, reception_positive_pct_unavailable, reception_excellent_pct_unavailable, attack_total_unavailable, attack_errors_unavailable, attack_blocked_unavailable, attack_kills_unavailable)
      ),
      player_match_stats(
                *
      )
    `)
        .eq("player_id", playerId);

    if (appError) throw appError;

    const appearancesWithMaskedStats = (appearances ?? []).map((appearance) => {
        const match = Array.isArray(appearance.matches) ? appearance.matches[0] : appearance.matches;
        const unavailableStats = getUnavailableStatSet(match?.match_unavailable_stats);
        const statsRows = Array.isArray(appearance.player_match_stats)
            ? appearance.player_match_stats
            : appearance.player_match_stats
                ? [appearance.player_match_stats]
                : [];

        return {
            ...appearance,
            player_match_stats: statsRows.map((stats) =>
                maskUnavailableStatValues(stats, unavailableStats),
            ),
        };
    });

    return {
        player: {
            ...player,
            position_name: positionDetails?.position_name ?? null,
            position_name_ee: positionDetails?.position_name_ee ?? null,
        },
        appearances: appearancesWithMaskedStats,
    };
}

export const playerOptions = (playerId: number, source: PlayersSource = "men") =>
    queryOptions({
        queryKey: ["player", source, playerId],
        queryFn: () => fetchPlayer(playerId, source),
    });
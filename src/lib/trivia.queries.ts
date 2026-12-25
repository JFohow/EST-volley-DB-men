import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { womenSupabase } from "@/integrations/supabase/women-client";
import { formatPlayerName } from "@/lib/player-name";
import { isKnownSetScore } from "@/lib/set-scores";

type TriviaMatchBase = {
    match_id: number;
    match_date: string;
    opponent: string;
    opponent_en: string | null;
    competition: string | null;
    competition_en: string | null;
    city: string | null;
    city_en: string | null;
    country?: string | null;
    country_en?: string | null;
    estonia_sets: number;
    opponent_sets: number;
    has_additional_sets: boolean;
    vm: boolean | null;
    am: boolean | null;
    mam: boolean | null;
};

type MatchSetRow = {
    match_id: number;
    set_number: number;
    estonia_points: number | null;
    opponent_points: number | null;
    set_duration: number | null;
};

type AppearanceRow = {
    match_id: number;
    player_id: number;
    shirt_number: number | null;
    sets_played_all: number | null;
};

type PlayerRow = {
    player_id: number;
    first_name: string;
    last_name: string;
    previous_last_name?: string | null;
    height_cm: number | null;
    position: string | null;
    birth_date: string | null;
};

function parseIsoDateParts(value: string) {
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);
    return { year, month, day };
}

const MS_PER_DAY = 86400000;

function ageOn(birthDate: string, onDate: string): { years: number; days: number; remainderDays: number } {
    const birth = parseIsoDateParts(birthDate);
    const on = parseIsoDateParts(onDate);
    const onUtc = Date.UTC(on.year, on.month - 1, on.day);
    const days = Math.round((onUtc - Date.UTC(birth.year, birth.month - 1, birth.day)) / MS_PER_DAY);
    let years = on.year - birth.year;
    if (on.month < birth.month || (on.month === birth.month && on.day < birth.day)) years -= 1;
    const lastBirthdayUtc = Date.UTC(birth.year + years, birth.month - 1, birth.day);
    const remainderDays = Math.round((onUtc - lastBirthdayUtc) / MS_PER_DAY);
    return { years, days, remainderDays };
}

function buildAgeRow(player: PlayerRow, match: TriviaMatchBase): TriviaPlayerAgeRow | null {
    if (!player.birth_date) return null;
    const age = ageOn(player.birth_date, match.match_date);
    return {
        playerId: player.player_id,
        name: formatPlayerName(player.first_name, player.last_name, player.previous_last_name),
        date: match.match_date,
        matchId: match.match_id,
        opponent: match.opponent,
        opponentEn: match.opponent_en,
        estoniaSets: match.estonia_sets,
        opponentSets: match.opponent_sets,
        hasAdditionalSets: match.has_additional_sets,
        ageYears: age.years,
        ageRemainderDays: age.remainderDays,
        ageDays: age.days,
    };
}

function keepBestPerPlayer(
    rows: TriviaPlayerAgeRow[],
    isBetter: (candidate: TriviaPlayerAgeRow, current: TriviaPlayerAgeRow) => boolean
): TriviaPlayerAgeRow[] {
    const best = new Map<number, TriviaPlayerAgeRow>();
    for (const row of rows) {
        const current = best.get(row.playerId);
        if (!current || isBetter(row, current)) best.set(row.playerId, row);
    }
    return [...best.values()];
}

const PAGE_SIZE = 1000;

export type TriviaMode = "official" | "competitive" | "nonCompetitive" | "all";

export type TriviaCityRow = {
    city: string;
    cityEn: string | null;
    count: number;
    won: number;
    draw: number;
    lost: number;
    wonPct: number;
    share: number;
    firstYear: string;
    lastYear: string;
};

export type TriviaCountryRow = {
    country: string;
    countryEn: string | null;
    count: number;
    won: number;
    draw: number;
    lost: number;
    wonPct: number;
    share: number;
    firstYear: string;
    lastYear: string;
};

export type TriviaMatchTotalRow = {
    matchId: number;
    matchDate: string;
    opponent: string;
    opponentEn: string | null;
    competition: string | null;
    competitionEn: string | null;
    estoniaSets: number;
    opponentSets: number;
    hasAdditionalSets: boolean;
    estoniaPoints: number;
    opponentPoints: number;
    totalPoints: number;
    setScores: { estoniaPoints: number; opponentPoints: number }[];
};

export type TriviaSetRow = {
    matchId: number;
    matchDate: string;
    estoniaSets: number;
    opponentSets: number;
    hasAdditionalSets: boolean;
    setNumber: number;
    estoniaPoints: number;
    opponentPoints: number;
    totalPoints: number;
    setDuration: number | null;
    opponent: string;
    opponentEn: string | null;
    competition: string | null;
    competitionEn: string | null;
};

export type TriviaMatchDurationRow = {
    matchId: number;
    matchDate: string;
    opponent: string;
    opponentEn: string | null;
    competition: string | null;
    competitionEn: string | null;
    estoniaSets: number;
    opponentSets: number;
    hasAdditionalSets: boolean;
    durationMinutes: number;
};

export type TriviaPlayerHeightRow = {
    playerId: number;
    name: string;
    heightCm: number;
    position: string | null;
};

export type TriviaPlayerAgeRow = {
    playerId: number;
    name: string;
    date: string;
    matchId: number;
    opponent: string;
    opponentEn: string | null;
    estoniaSets: number;
    opponentSets: number;
    hasAdditionalSets: boolean;
    ageYears: number;
    ageRemainderDays: number;
    ageDays: number;
};

export type TriviaAgeBasis = "roster" | "played";

export type TriviaAgeRankings = {
    youngestPlayers: TriviaPlayerAgeRow[];
    oldestPlayers: TriviaPlayerAgeRow[];
    oldestDebutPlayers: TriviaPlayerAgeRow[];
};

export type TriviaShirtNumberRow = {
    shirtNumber: number;
    players: string[];
};

export type TriviaModeData = {
    tallestPlayers: TriviaPlayerHeightRow[];
    shortestPlayers: TriviaPlayerHeightRow[];
    ageRankings: Record<TriviaAgeBasis, TriviaAgeRankings>;
    shirtNumbers: TriviaShirtNumberRow[];
    topCities: TriviaCityRow[];
    topAbroadCities: TriviaCityRow[];
    topCountries: TriviaCountryRow[];
    mostEstoniaPointsMatches: TriviaMatchTotalRow[];
    leastEstoniaPointsMatches: TriviaMatchTotalRow[];
    mostOpponentPointsMatches: TriviaMatchTotalRow[];
    leastOpponentPointsMatches: TriviaMatchTotalRow[];
    mostTotalPointsMatches: TriviaMatchTotalRow[];
    leastTotalPointsMatches: TriviaMatchTotalRow[];
    highestEstoniaSets: TriviaSetRow[];
    highestOpponentSets: TriviaSetRow[];
    lowestEstoniaSets: TriviaSetRow[];
    lowestOpponentSets: TriviaSetRow[];
    shortestSets: TriviaSetRow[];
    longestSets: TriviaSetRow[];
    shortestMatches: TriviaMatchDurationRow[];
    longestMatches: TriviaMatchDurationRow[];
};

export type TriviaRawData = {
    source: "men" | "women";
    matches: TriviaMatchBase[];
    sets: MatchSetRow[];
    appearances: AppearanceRow[];
    players: PlayerRow[];
};

export type TriviaEra = "25" | "2set" | "15" | "all";
export type TriviaMatchLength = 3 | 4 | 5;

export type TriviaFilters = {
    mode: TriviaMode;
    era: TriviaEra;
    matchLength: TriviaMatchLength;
    years: string[];
    competitions: string[];
    opponents: string[];
};

export type TriviaFilterOption = { value: string; label: string };

export type TriviaFilterOptions = {
    years: string[];
    competitions: TriviaFilterOption[];
    opponents: TriviaFilterOption[];
};

const ERA_CUTOFF_DATE = "1999-01-01";
const WOMEN_25_ERA_CUTOFF_DATE = "1998-01-01";
const TWO_SET_ERA_MATCH_IDS = new Set<number>([41, 40, 39, 38, 37, 36, 35, 30]);
const OFFICIAL_SET_COUNT = 5;

function matchesMode(match: TriviaMatchBase, mode: TriviaMode): boolean {
    switch (mode) {
        case "official":
            return Boolean(match.am);
        case "competitive":
            return Boolean(match.vm);
        case "nonCompetitive":
            return Boolean(match.mam);
        case "all":
            return true;
    }
}

function matchesEra(match: TriviaMatchBase, era: TriviaEra, source: "men" | "women"): boolean {
    if (source === "women") {
        switch (era) {
            case "25":
                return match.match_date >= WOMEN_25_ERA_CUTOFF_DATE;
            case "2set":
                return false;
            case "15":
                return match.match_date < WOMEN_25_ERA_CUTOFF_DATE;
            case "all":
                return true;
        }
    }
    switch (era) {
        case "25":
            return match.match_date >= ERA_CUTOFF_DATE;
        case "2set":
            return TWO_SET_ERA_MATCH_IDS.has(match.match_id);
        case "15":
            return match.match_date < ERA_CUTOFF_DATE && !TWO_SET_ERA_MATCH_IDS.has(match.match_id);
        case "all":
            return true;
    }
}

function matchesLength(match: TriviaMatchBase, matchLength: TriviaMatchLength): boolean {
    return match.estonia_sets + match.opponent_sets <= matchLength;
}

function matchesYear(match: TriviaMatchBase, years: string[]): boolean {
    return years.length === 0 || years.includes(match.match_date.slice(0, 4));
}

function matchesCompetition(match: TriviaMatchBase, competitions: string[]): boolean {
    return competitions.length === 0 || (match.competition !== null && competitions.includes(match.competition));
}

function matchesOpponent(match: TriviaMatchBase, opponents: string[]): boolean {
    return opponents.length === 0 || opponents.includes(match.opponent);
}

export function buildTriviaFilterOptions(
    raw: TriviaRawData,
    filters: TriviaFilters,
    useEnglish: boolean,
): TriviaFilterOptions {
    const base = raw.matches.filter(
        (match) =>
            matchesMode(match, filters.mode) &&
            matchesEra(match, filters.era, raw.source) &&
            matchesLength(match, filters.matchLength),
    );

    const years = new Set<string>();
    const competitions = new Map<string, string>();
    const opponents = new Map<string, string>();

    for (const match of base) {
        if (matchesCompetition(match, filters.competitions) && matchesOpponent(match, filters.opponents)) {
            years.add(match.match_date.slice(0, 4));
        }

        if (
            match.competition &&
            matchesYear(match, filters.years) &&
            matchesOpponent(match, filters.opponents)
        ) {
            competitions.set(match.competition, useEnglish ? (match.competition_en ?? match.competition) : match.competition);
        }

        if (matchesYear(match, filters.years) && matchesCompetition(match, filters.competitions)) {
            opponents.set(match.opponent, useEnglish ? (match.opponent_en ?? match.opponent) : match.opponent);
        }
    }

    const toOptions = (map: Map<string, string>) =>
        [...map.entries()]
            .map(([value, label]) => ({ value, label }))
            .sort((a, b) => a.label.localeCompare(b.label));

    return {
        years: [...years].sort((a, b) => Number.parseInt(b, 10) - Number.parseInt(a, 10)),
        competitions: toOptions(competitions),
        opponents: toOptions(opponents),
    };
}

const estoniaHomeCities = new Set([
    "tallinn",
    "parnu",
    "pärnu",
    "rakvere",
    "tartu",
    "voru",
    "võru",
    "kuressaare",
    "paide",
]);

function normalizeText(value: string | null | undefined): string | null {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
}

function topBy<T>(items: T[], getValue: (item: T) => number, direction: "asc" | "desc") {
    const sorted = [...items].sort((a, b) => {
        const aValue = getValue(a);
        const bValue = getValue(b);

        if (aValue !== bValue) {
            return direction === "asc" ? aValue - bValue : bValue - aValue;
        }

        return 0;
    });

    return sorted.slice(0, 10);
}

async function fetchAllMatches(db: typeof supabase, source: "men" | "women"): Promise<TriviaMatchBase[]> {
    const rows: TriviaMatchBase[] = [];
    let from = 0;
    // Literal selects per source keep the Supabase row types precise.
    const selectColumns =
        source === "men"
            ? "match_id, match_date, opponent, opponent_en, competition, competition_en, city, city_en, country, country_en, estonia_sets, opponent_sets, has_additional_sets, vm, am, mam"
            : "match_id, match_date, opponent, opponent_en, competition, competition_en, city, city_en, country, country_en, estonia_sets, opponent_sets, has_additional_sets, vm, am, mam";

    while (true) {
        const { data, error } = await db
            .from("matches")
            .select(selectColumns)
            .order("match_id", { ascending: true })
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        const page = (data ?? []) as unknown as TriviaMatchBase[];
        rows.push(...page);

        if (page.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }

    return rows;
}

async function fetchAllMatchSets(db: typeof supabase): Promise<MatchSetRow[]> {
    const rows: MatchSetRow[] = [];
    let from = 0;

    while (true) {
        const { data, error } = await db
            .from("match_sets")
            .select("match_id, set_number, estonia_points, opponent_points, set_duration")
            .order("match_set_id", { ascending: true })
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        const page = (data ?? []) as MatchSetRow[];
        rows.push(...page);

        if (page.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }

    return rows;
}

async function fetchAllAppearances(db: typeof supabase): Promise<AppearanceRow[]> {
    const rows: AppearanceRow[] = [];
    let from = 0;

    while (true) {
        const { data, error } = await db
            .from("appearances")
            .select("match_id, player_id, shirt_number, sets_played_all")
            .order("appearance_id", { ascending: true })
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        const page = (data ?? []) as AppearanceRow[];
        rows.push(...page);

        if (page.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }

    return rows;
}

async function fetchAllPlayers(db: typeof supabase, source: "men" | "women"): Promise<PlayerRow[]> {
    const rows: PlayerRow[] = [];
    let from = 0;

    // Literal selects per source keep the Supabase row types precise.
    while (true) {
        const selectQuery =
            source === "women"
                ? db.from("players").select("player_id, first_name, last_name, previous_last_name, height_cm, position, birth_date")
                : db.from("players").select("player_id, first_name, last_name, height_cm, position, birth_date");
        const { data, error } = await selectQuery
            .order("player_id", { ascending: true })
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        const page = (data ?? []) as PlayerRow[];
        rows.push(...page);

        if (page.length < PAGE_SIZE) break;
        from += PAGE_SIZE;
    }

    return rows;
}

async function fetchTriviaData(source: "men" | "women" = "men"): Promise<TriviaRawData> {
    const db = source === "women" ? womenSupabase : supabase;
    const [matches, sets, appearances, players] = await Promise.all([
        fetchAllMatches(db, source),
        fetchAllMatchSets(db),
        fetchAllAppearances(db),
        fetchAllPlayers(db, source),
    ]);
    return { source, matches, sets, appearances, players };
}

export function buildTriviaModeData(raw: TriviaRawData, filters: TriviaFilters): TriviaModeData {
    const { matches, appearances, players } = raw;
    const playersById = new Map(players.map((player) => [player.player_id, player]));
    // Official matches only count the first OFFICIAL_SET_COUNT sets; higher set numbers are additional sets.
    const setNumberLimit = filters.mode === "official" ? OFFICIAL_SET_COUNT : Number.POSITIVE_INFINITY;
    const sets = raw.sets.filter((set) => set.set_number <= setNumberLimit);

    const setsByMatch = new Map<number, MatchSetRow[]>();
    for (const set of sets) {
        const current = setsByMatch.get(set.match_id) ?? [];
        current.push(set);
        setsByMatch.set(set.match_id, current);
    }

    const matchesById = new Map(matches.map((item) => [item.match_id, item]));
    const allSetRows = sets
        .map((set) => {
            const match = matchesById.get(set.match_id);
            if (!match || !isKnownSetScore(set)) return null;

            return {
                matchId: match.match_id,
                matchDate: match.match_date,
                estoniaSets: match.estonia_sets,
                opponentSets: match.opponent_sets,
                hasAdditionalSets: match.has_additional_sets,
                setNumber: set.set_number,
                estoniaPoints: set.estonia_points,
                opponentPoints: set.opponent_points,
                totalPoints: set.estonia_points + set.opponent_points,
                setDuration: set.set_duration,
                opponent: match.opponent,
                opponentEn: match.opponent_en,
                competition: match.competition,
                competitionEn: match.competition_en,
            } satisfies TriviaSetRow;
        })
        .filter((row): row is TriviaSetRow => row !== null);

    function buildModeData(predicate: (match: TriviaMatchBase) => boolean): TriviaModeData {
        const filteredMatches = matches.filter(predicate);
        const filteredMatchIds = new Set(filteredMatches.map((match) => match.match_id));
        const filteredSetRows = allSetRows.filter((row) => filteredMatchIds.has(row.matchId));

        const filteredAppearances = appearances.filter((row) => filteredMatchIds.has(row.match_id));
        const heightRows: TriviaPlayerHeightRow[] = [];
        for (const playerId of new Set(filteredAppearances.map((row) => row.player_id))) {
            const player = playersById.get(playerId);
            if (!player || player.height_cm === null) continue;
            heightRows.push({
                playerId,
                name: formatPlayerName(player.first_name, player.last_name, player.previous_last_name),
                heightCm: player.height_cm,
                position: player.position,
            });
        }

        const shirtMap = new Map<number, Map<number, string>>();
        for (const row of filteredAppearances) {
            const player = playersById.get(row.player_id);
            if (row.shirt_number === null || !player) continue;
            const wearers = shirtMap.get(row.shirt_number) ?? new Map<number, string>();
            wearers.set(player.player_id, formatPlayerName(player.first_name, player.last_name, player.previous_last_name));
            shirtMap.set(row.shirt_number, wearers);
        }
        const shirtNumberRows: TriviaShirtNumberRow[] = [...shirtMap.entries()]
            .sort(([a], [b]) => a - b)
            .map(([shirtNumber, wearers]) => ({
                shirtNumber,
                players: [...wearers.values()].sort((a, b) => a.localeCompare(b, "et-EE")),
            }));

        const cityMap = new Map<
            string,
            {
                city: string;
                cityEnCounts: Map<string, number>;
                count: number;
                won: number;
                draw: number;
                lost: number;
                firstDate: string;
                lastDate: string;
            }
        >();
        for (const match of filteredMatches) {
            const city = normalizeText(match.city);
            const cityEn = normalizeText(match.city_en);

            if (!city) continue;

            const current = cityMap.get(city) ?? {
                city,
                cityEnCounts: new Map<string, number>(),
                count: 0,
                won: 0,
                draw: 0,
                lost: 0,
                firstDate: match.match_date,
                lastDate: match.match_date,
            };
            current.count += 1;
            if (match.estonia_sets > match.opponent_sets) current.won += 1;
            else if (match.estonia_sets < match.opponent_sets) current.lost += 1;
            else current.draw += 1;
            if (match.match_date < current.firstDate) current.firstDate = match.match_date;
            if (match.match_date > current.lastDate) current.lastDate = match.match_date;
            if (cityEn) {
                current.cityEnCounts.set(cityEn, (current.cityEnCounts.get(cityEn) ?? 0) + 1);
            }
            cityMap.set(city, current);
        }

        const cityRows = [...cityMap.values()].map((item) => {
            let cityEn: string | null = null;
            let best = 0;

            for (const [name, count] of item.cityEnCounts.entries()) {
                if (count > best) {
                    best = count;
                    cityEn = name;
                }
            }

            return {
                city: item.city,
                cityEn,
                count: item.count,
                won: item.won,
                draw: item.draw,
                lost: item.lost,
                wonPct: item.count > 0 ? (item.won / item.count) * 100 : 0,
                share: filteredMatches.length > 0 ? (item.count / filteredMatches.length) * 100 : 0,
                firstYear: item.firstDate.slice(0, 4),
                lastYear: item.lastDate.slice(0, 4),
            };
        });

        const matchTotals: TriviaMatchTotalRow[] = [];
        const matchDurations: TriviaMatchDurationRow[] = [];

        for (const match of filteredMatches) {
            const matchSets = setsByMatch.get(match.match_id) ?? [];
            if (matchSets.length === 0) continue;
            // Totals would be incomplete if any set score is unknown.
            if (!matchSets.every(isKnownSetScore)) continue;

            const estoniaPoints = matchSets.reduce((sum, set) => sum + (set.estonia_points ?? 0), 0);
            const opponentPoints = matchSets.reduce((sum, set) => sum + (set.opponent_points ?? 0), 0);

            matchTotals.push({
                matchId: match.match_id,
                matchDate: match.match_date,
                opponent: match.opponent,
                opponentEn: match.opponent_en,
                competition: match.competition,
                competitionEn: match.competition_en,
                estoniaSets: match.estonia_sets,
                opponentSets: match.opponent_sets,
                hasAdditionalSets: match.has_additional_sets,
                estoniaPoints,
                opponentPoints,
                totalPoints: estoniaPoints + opponentPoints,
                setScores: [...matchSets]
                    .sort((a, b) => a.set_number - b.set_number)
                    .map((set) => ({
                        estoniaPoints: set.estonia_points ?? 0,
                        opponentPoints: set.opponent_points ?? 0,
                    })),
            });

            const durationValues = matchSets
                .map((set) => set.set_duration)
                .filter((duration): duration is number => typeof duration === "number" && Number.isFinite(duration));

            if (durationValues.length > 0) {
                const durationMinutes = durationValues.reduce((sum, duration) => sum + duration, 0);
                matchDurations.push({
                    matchId: match.match_id,
                    matchDate: match.match_date,
                    opponent: match.opponent,
                    opponentEn: match.opponent_en,
                    competition: match.competition,
                    competitionEn: match.competition_en,
                    estoniaSets: match.estonia_sets,
                    opponentSets: match.opponent_sets,
                    hasAdditionalSets: match.has_additional_sets,
                    durationMinutes,
                });
            }
        }

        const buildAgeRankings = (
            rankingSource: AppearanceRow[],
            debutSource: AppearanceRow[]
        ): TriviaAgeRankings => {
            const ageRows: TriviaPlayerAgeRow[] = [];
            for (const row of rankingSource) {
                const player = playersById.get(row.player_id);
                const match = matchesById.get(row.match_id);
                if (!player || !match) continue;
                const ageRow = buildAgeRow(player, match);
                if (ageRow) ageRows.push(ageRow);
            }

            const debutMatches = new Map<number, TriviaMatchBase>();
            for (const row of debutSource) {
                const match = matchesById.get(row.match_id);
                if (!match) continue;
                const current = debutMatches.get(row.player_id);
                if (!current || match.match_date < current.match_date) debutMatches.set(row.player_id, match);
            }
            const debutRows: TriviaPlayerAgeRow[] = [];
            for (const [playerId, match] of debutMatches) {
                const player = playersById.get(playerId);
                const ageRow = player ? buildAgeRow(player, match) : null;
                if (ageRow) debutRows.push(ageRow);
            }

            return {
                youngestPlayers: keepBestPerPlayer(ageRows, (candidate, current) => candidate.ageDays < current.ageDays).sort(
                    (a, b) => a.ageDays - b.ageDays
                ),
                oldestPlayers: keepBestPerPlayer(ageRows, (candidate, current) => candidate.ageDays > current.ageDays).sort(
                    (a, b) => b.ageDays - a.ageDays
                ),
                oldestDebutPlayers: debutRows.sort((a, b) => b.ageDays - a.ageDays),
            };
        };

        const playedAppearances = appearances.filter((row) => (row.sets_played_all ?? 0) > 0);
        const ageRankings: Record<TriviaAgeBasis, TriviaAgeRankings> = {
            roster: buildAgeRankings(filteredAppearances, appearances),
            played: buildAgeRankings(
                filteredAppearances.filter((row) => (row.sets_played_all ?? 0) > 0),
                playedAppearances
            ),
        };

        const setsWithDuration = filteredSetRows.filter(
            (row) => typeof row.setDuration === "number" && Number.isFinite(row.setDuration)
        );

        const countryMap = new Map<
            string,
            {
                country: string;
                countryEnCounts: Map<string, number>;
                count: number;
                won: number;
                draw: number;
                lost: number;
                firstDate: string;
                lastDate: string;
            }
        >();
        for (const match of filteredMatches) {
            const country = normalizeText(match.country);
            const countryEn = normalizeText(match.country_en);

            if (!country) continue;

            const current = countryMap.get(country) ?? {
                country,
                countryEnCounts: new Map<string, number>(),
                count: 0,
                won: 0,
                draw: 0,
                lost: 0,
                firstDate: match.match_date,
                lastDate: match.match_date,
            };
            current.count += 1;
            if (match.estonia_sets > match.opponent_sets) current.won += 1;
            else if (match.estonia_sets < match.opponent_sets) current.lost += 1;
            else current.draw += 1;
            if (match.match_date < current.firstDate) current.firstDate = match.match_date;
            if (match.match_date > current.lastDate) current.lastDate = match.match_date;
            if (countryEn) {
                current.countryEnCounts.set(countryEn, (current.countryEnCounts.get(countryEn) ?? 0) + 1);
            }
            countryMap.set(country, current);
        }

        const countryRows: TriviaCountryRow[] = [...countryMap.values()].map((item) => {
            let countryEn: string | null = null;
            let best = 0;

            for (const [name, count] of item.countryEnCounts.entries()) {
                if (count > best) {
                    best = count;
                    countryEn = name;
                }
            }

            return {
                country: item.country,
                countryEn,
                count: item.count,
                won: item.won,
                draw: item.draw,
                lost: item.lost,
                wonPct: item.count > 0 ? (item.won / item.count) * 100 : 0,
                share: filteredMatches.length > 0 ? (item.count / filteredMatches.length) * 100 : 0,
                firstYear: item.firstDate.slice(0, 4),
                lastYear: item.lastDate.slice(0, 4),
            };
        });

        return {
            tallestPlayers: [...heightRows].sort((a, b) => b.heightCm - a.heightCm),
            shortestPlayers: [...heightRows].sort((a, b) => a.heightCm - b.heightCm),
            ageRankings,
            shirtNumbers: shirtNumberRows,
            topCities: topBy(cityRows, (item) => item.count, "desc"),
            topAbroadCities: topBy(
                cityRows.filter((item) => !estoniaHomeCities.has(item.city.toLocaleLowerCase("et-EE"))),
                (item) => item.count,
                "desc"
            ),
            topCountries: topBy(countryRows, (item) => item.count, "desc"),
            mostEstoniaPointsMatches: topBy(matchTotals, (item) => item.estoniaPoints, "desc"),
            leastEstoniaPointsMatches: topBy(matchTotals, (item) => item.estoniaPoints, "asc"),
            mostOpponentPointsMatches: topBy(matchTotals, (item) => item.opponentPoints, "desc"),
            leastOpponentPointsMatches: topBy(matchTotals, (item) => item.opponentPoints, "asc"),
            mostTotalPointsMatches: topBy(matchTotals, (item) => item.totalPoints, "desc"),
            leastTotalPointsMatches: topBy(matchTotals, (item) => item.totalPoints, "asc"),
            highestEstoniaSets: topBy(filteredSetRows, (item) => item.estoniaPoints, "desc"),
            highestOpponentSets: topBy(filteredSetRows, (item) => item.opponentPoints, "desc"),
            lowestEstoniaSets: topBy(filteredSetRows, (item) => item.estoniaPoints, "asc"),
            lowestOpponentSets: topBy(filteredSetRows, (item) => item.opponentPoints, "asc"),
            shortestSets: topBy(setsWithDuration, (item) => item.setDuration ?? 0, "asc"),
            longestSets: topBy(setsWithDuration, (item) => item.setDuration ?? 0, "desc"),
            shortestMatches: topBy(matchDurations, (item) => item.durationMinutes, "asc"),
            longestMatches: topBy(matchDurations, (item) => item.durationMinutes, "desc"),
        };
    }

    return buildModeData(
        (match) =>
            matchesMode(match, filters.mode) &&
            matchesEra(match, filters.era, raw.source) &&
            matchesLength(match, filters.matchLength) &&
            matchesYear(match, filters.years) &&
            matchesCompetition(match, filters.competitions) &&
            matchesOpponent(match, filters.opponents),
    );
}

export const triviaOptions = (source: "men" | "women" = "men") =>
    queryOptions({
        queryKey: ["trivia", source],
        queryFn: () => fetchTriviaData(source),
    });

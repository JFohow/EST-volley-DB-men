import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getLastNameForMatch, matchOptions } from "@/lib/match-stats.queries";
import { playerPath, type DataSource } from "@/lib/data-source";
import { getByStatsVersion, pickStatsRowForScope } from "@/lib/stats-version";
import { UnknownStat } from "@/components/unknown-stat";
import { getAttackErrorsCombined, hasCombinedAttackErrors } from "@/lib/attack-errors";
import { getUnavailableStatSet, isStatBaseZero, isStatUnavailable } from "@/lib/match-unavailable-stats";
import { bySetNumber, formatSetScore } from "@/lib/set-scores";
import { BarChart3, Calendar, ChevronDown, Clock, ExternalLink, MapPin, Newspaper } from "lucide-react";
import { getMatchSources, getStatsUrl } from "@/lib/match-sources";
import { getCountryFlag } from "@/lib/country-flags";
import { useTranslation } from "react-i18next";
import { isValidElement, useState, type ReactNode } from "react";

const PERCENT_FIELDS = new Set([
    "reception_positive_pct",
    "reception_excellent_pct",
    "attack_kill_pct",
    "attack_efficiency",
]);

export const Route = createFileRoute("/match/$matchId")({
    loader: ({ context, params }) =>
        context.queryClient.ensureQueryData(matchOptions(Number(params.matchId))),

    component: MatchStatsRoute,
});

function MatchStatsRoute() {
    const { matchId } = Route.useParams();
    return <MatchStatsPage matchId={Number(matchId)} />;
}

export function MatchStatsPage({ matchId, source = "men" }: { matchId: number; source?: DataSource }) {
    const { t, i18n } = useTranslation();

    const { data } = useSuspenseQuery(matchOptions(matchId, source));

    const match = data.match;
    const players = data.players;
    const unavailableStats = getUnavailableStatSet(match.match_unavailable_stats);

    // determine available stats versions across players (e.g. 'ALL', 'AM')
    const availableStatVersions = new Set<string>();
    players.forEach((p: any) => {
        (p.player_match_stats ?? []).forEach((r: any) => {
            if (r?.stats_version) availableStatVersions.add(r.stats_version);
        });
    });

    const hasMultipleStatVersions = availableStatVersions.size > 1;
    const showStatsToggle = !!match.has_additional_sets && hasMultipleStatVersions;

    const [statsMode, setStatsMode] = useState<"official" | "all">(
        showStatsToggle ? "official" : "all",
    );

    // Team totals are stored per stats version; show the row for the active mode.
    const activeTeamTotals = getByStatsVersion(
        data.teamTotalsByVersion,
        statsMode === "official" ? "AM" : "ALL",
    );
    const teamTotals: Record<string, number | null> = activeTeamTotals ?? {};
    const hasTeamTotalRow = activeTeamTotals != null;

    const currentLanguage = i18n.language?.startsWith("et") ? "et" : "en";

    const opponent =
        currentLanguage === "et" ? match.opponent : (match.opponent_en ?? match.opponent);
    const competition =
        currentLanguage === "et" ? match.competition : (match.competition_en ?? match.competition);
    const city = match.city_en ?? match.city;
    const estoniaLabel = t("common.estonia");
    const sourceUrl = getStatsUrl(match);
    const matchSources = getMatchSources(match);



    const hasSixthSet = players.some((p: any) =>
        (p.player_match_stats ?? []).some((r: any) => Boolean(r?.set6_position)),
    );

    const setsInOrder = [...(match.match_sets ?? [])].sort(bySetNumber);
    const totalMinutes = setsInOrder.reduce((sum, set) => sum + (set.set_duration ?? 0), 0);
    const officialSetCount = match.estonia_sets + match.opponent_sets;
    const officialSets = setsInOrder.filter((set) => set.set_number <= officialSetCount);
    const additionalSets = setsInOrder.filter((set) => set.set_number > officialSetCount);

    const formatStat = (value: number | null): string => {
        if (value == null) return "-";
        // Zero counts are shown blank to keep the table clean; percentages use formatPercent and keep 0%.
        if (value === 0) return "";
        if (typeof value === "number") {
            if (value > 100) return Math.round(value).toString();
            return value % 1 === 0 ? Math.round(value).toString() : value.toFixed(1);
        }
        return "-";
    };

    const formatPercent = (value: number | null): string => {
        if (value == null) return "";
        return `${Math.round(Number(value))}%`;
    };

    // W-P (plus/minus): positive values get a leading "+".
    const formatPlusMinus = (value: number): string => (value > 0 ? `+${Math.round(value)}` : formatStat(value));

    const formatField = (fieldName: string, value: number | null): string => {
        if (value == null) return "";

        if (fieldName === "attack_efficiency") {
            return formatPercent(value);
        }
        if (fieldName.includes("pct") || fieldName === "attack_kill_pct") {
            return formatPercent(value);
        }
        if (fieldName === "plus_minus") return formatPlusMinus(Number(value));
        return formatStat(Number(value));
    };

    const safeInt = (v: any) => (typeof v === "number" && Number.isInteger(v) ? v : 0);

    const computeAttackEff = (stats: any) => {
        if (!stats) return null;
        const attackTotRaw = stats.attack_total;
        const attackTot = safeInt(attackTotRaw);

        // If attack total is null/zero or invalid, show no value
        if (attackTotRaw == null || attackTot === 0) return null;

        const attackExc = safeInt(stats.attack_kills);
        const attackErrCombined = getAttackErrorsCombined(stats) ?? safeInt(stats.attack_errors) + safeInt(stats.attack_blocked);

        return ((attackExc - attackErrCombined) / attackTot) * 100;
    };

    const computeAttackKillPct = (stats: any) => {
        if (!stats) return null;
        const attackTotRaw = stats.attack_total;
        const attackTot = safeInt(attackTotRaw);

        if (attackTotRaw == null || attackTot === 0) return null;

        const attackExc = safeInt(stats.attack_kills);
        return (attackExc / attackTot) * 100;
    };

    const setColumns = hasSixthSet ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];

    const getSetPosition = (
        stats:
            | {
                set1_position?: string | null;
                set2_position?: string | null;
                set3_position?: string | null;
                set4_position?: string | null;
                set5_position?: string | null;
                set6_position?: string | null;
            }
            | null
            | undefined,
        setNumber: number,
    ) => {
        if (!stats) return "";
        // The AM (official) view only covers the official sets, not additional sets.
        if (statsMode === "official" && setNumber > match.estonia_sets + match.opponent_sets) return "";
        if (setNumber === 1) return stats.set1_position ?? "";
        if (setNumber === 2) return stats.set2_position ?? "";
        if (setNumber === 3) return stats.set3_position ?? "";
        if (setNumber === 4) return stats.set4_position ?? "";
        if (setNumber === 5) return stats.set5_position ?? "";
        if (setNumber === 6) return stats.set6_position ?? "";
        return "";
    };

    const statColumns = [
        { field: "points", label: "PTS" },
        { field: "break_points", label: "BP" },
        { field: "plus_minus", label: "W-P" },
    ];

    const serveColumns = [
        { field: "serve_total", label: "Tot" },
        { field: "serve_errors", label: "Err" },
        { field: "serve_aces", label: "Ace" },
    ];

    const receptionColumns = [
        { field: "reception_total", label: "Tot" },
        { field: "reception_errors", label: "Err" },
        { field: "reception_positive_pct", label: "Pos%" },
        { field: "reception_excellent_pct", label: "Exc%" },
    ];

    // Older matches publish only total attack errors (out-of-bounds + blocked), shown as one "Errors" column.
    const attackErrorsCombinedMatch =
        (hasTeamTotalRow && teamTotals.attack_errors_combined != null && teamTotals.attack_blocked == null) ||
        hasCombinedAttackErrors(players.flatMap((p: any) => p.player_match_stats ?? []));

    // "Errors" spans the width of the Err and Blk columns it replaces.
    const attackColumns: { field: string; label: string; span?: number }[] = attackErrorsCombinedMatch
        ? [
            { field: "attack_total", label: "Tot" },
            { field: "attack_errors_combined", label: "Errors", span: 2 },
            { field: "attack_kills", label: "Exc." },
            { field: "attack_kill_pct", label: "Exc.%" },
            { field: "attack_efficiency", label: "Eff%" },
        ]
        : [
            { field: "attack_total", label: "Tot" },
            { field: "attack_errors", label: "Err" },
            { field: "attack_blocked", label: "Blk" },
            { field: "attack_kills", label: "Exc." },
            { field: "attack_kill_pct", label: "Exc.%" },
            { field: "attack_efficiency", label: "Eff%" },
        ];

    const blockColumns = [{ field: "block_points", label: "PTS" }];

    const getPlayerFullName = (player: any) => {
        const p = Array.isArray(player.players) ? player.players[0] : player.players;
        return `${p?.first_name} ${p ? getLastNameForMatch(p, match.match_date, source) : ""}`;
    };

    // A second position (e.g. OPP / OH) is shown only for players who played two positions in this match.
    const formatPlayerPositions = (player: any) => {
        const primary = player.player_position_in_match;
        const secondary = player.player_position_in_match_2;
        if (primary && secondary) return `${primary} / ${secondary}`;
        return primary || "—";
    };

    const hasAnyPlayerStats = players.some((p: any) => (p.player_match_stats ?? []).length > 0);
    // Set positions are recorded per match: if any player has one, a player without one did not play.
    const matchHasSetPositions = players.some((p: any) =>
        (p.player_match_stats ?? []).some((r: any) => [1, 2, 3, 4, 5, 6].some((set) => getSetPosition(r, set) !== "")),
    );
    const attackCellCount = attackColumns.reduce((count, col) => count + (col.span ?? 1), 0);
    const statFieldCount =
        setColumns.length + statColumns.length + serveColumns.length + receptionColumns.length + attackCellCount + blockColumns.length;

    // With no player stats and no team totals row, the note also covers the totals row.
    const totalsUnderNote = !hasAnyPlayerStats && !hasTeamTotalRow;
    const noStatsRowSpan = players.length + (totalsUnderNote ? 1 : 0);

    // Number, name and set columns take their content width; the rest share the remaining width equally.
    const flexibleColumnCount =
        statColumns.length + serveColumns.length + receptionColumns.length + attackCellCount + blockColumns.length;

    // Use one row per player, the same row the table displays for the active mode.
    const getPlayerStats = (player: any) => {
        return pickStatsRowForScope<any>(
            player.player_match_stats,
            match,
            statsMode === "official" ? "official" : "all",
        );
    };

    // Calculate totals
    const calculateTotals = () => {
        const totals: Record<string, number> = {};
        const counts: Record<string, number> = {};
        let receptionPositiveCount = 0;
        let receptionExcellentCount = 0;
        const allFields = [
            ...statColumns,
            ...serveColumns,
            ...receptionColumns,
            ...attackColumns,
            ...blockColumns,
        ];

        allFields.forEach((col) => {
            totals[col.field] = 0;
            counts[col.field] = 0;
        });

        players.forEach((player) => {
            const stats = getPlayerStats(player);
            if (!stats) return;

            allFields.forEach((col) => {
                const value = stats[col.field as keyof typeof stats];
                if (typeof value === "number" && value !== null && !unavailableStats.has(col.field)) {
                    if (
                        col.field !== "reception_positive_pct" &&
                        col.field !== "reception_excellent_pct" &&
                        col.field !== "attack_kill_pct" &&
                        col.field !== "attack_efficiency"
                    ) {
                        totals[col.field] += value;
                    }
                }
            });

            const playerReceptionTotal = stats.reception_total;
            if (typeof playerReceptionTotal === "number" && playerReceptionTotal > 0) {
                if (typeof stats.reception_positive_pct === "number") {
                    receptionPositiveCount += playerReceptionTotal * (stats.reception_positive_pct / 100);
                }

                if (typeof stats.reception_excellent_pct === "number") {
                    receptionExcellentCount += playerReceptionTotal * (stats.reception_excellent_pct / 100);
                }
            }
        });

        return { totals, counts, receptionPositiveCount, receptionExcellentCount };
    };

    const { totals, receptionPositiveCount, receptionExcellentCount } = calculateTotals();

    // Stats a libero cannot produce in a match: shown as "—" (not applicable).
    const LIBERO_NEVER_FIELDS = new Set([
        "points",
        "break_points",
        "serve_total",
        "serve_errors",
        "serve_aces",
        "block_points",
    ]);
    const LIBERO_NOT_APPLICABLE_FIELDS = new Set([
        ...LIBERO_NEVER_FIELDS,
        "attack_total",
        "attack_errors",
        "attack_errors_combined",
        "attack_blocked",
        "attack_kills",
        "attack_kill_pct",
        "attack_efficiency",
    ]);

    // Player cell: "—" for libero not-applicable stats, "?" when the value is unknown, blank when a
    // percentage has no base (total 0), and blank when the match has set positions but this player has none (did not play).
    const renderPlayerStat = (fieldName: string, stats: any): ReactNode => {
        if (!stats) return <UnknownStat />;
        const playerHasSetPositions = [1, 2, 3, 4, 5, 6].some((set) => getSetPosition(stats, set) !== "");
        if (!playerHasSetPositions && matchHasSetPositions) return "";
        // Liberos never score, serve, block or attack, so these cells are always "—".
        if (stats.player_position_in_match === "LIB" && LIBERO_NOT_APPLICABLE_FIELDS.has(fieldName)) return "—";
        const isPercentField = fieldName.includes("pct") || fieldName === "attack_efficiency";
        let value: number | null;
        if (fieldName === "attack_kill_pct") value = stats.attack_kill_pct ?? computeAttackKillPct(stats);
        else if (fieldName === "attack_efficiency") value = stats.attack_efficiency ?? computeAttackEff(stats);
        else value = stats[fieldName] ?? null;

        if (isStatUnavailable(fieldName, unavailableStats)) return <UnknownStat />;

        if (value === 0 && !isPercentField) return <span className="zero-stat">0</span>;
        if (value == null) return isStatBaseZero(fieldName, stats) ? "" : <UnknownStat />;
        return formatField(fieldName, value);
    };

    // Team attack efficiency comes from player sums, so it shows "?" if any player's attack input shows "?".
    const ATTACK_INPUT_FIELDS = attackErrorsCombinedMatch
        ? ["attack_total", "attack_errors_combined", "attack_kills"]
        : ["attack_total", "attack_errors", "attack_blocked", "attack_kills"];
    const hasUnknownPlayerAttack = players.some((player) => {
        const stats = getPlayerStats(player);
        if (!stats) return true;
        const cellStats = { ...stats, player_position_in_match: player.player_position_in_match };
        return ATTACK_INPUT_FIELDS.some((field) => {
            const cell = renderPlayerStat(field, cellStats);
            return isValidElement(cell) && cell.type === UnknownStat;
        });
    });

    const getStatValue = (fieldName: string): ReactNode => {
        // Without a team totals row for the active stats version, totals are unknown rather than player sums.
        if (!hasTeamTotalRow) return <UnknownStat />;
        // Team attack efficiency is summed from players only when every player's attack input is known.
        if (fieldName === "attack_efficiency" && !hasUnknownPlayerAttack && !isStatUnavailable(fieldName, unavailableStats)) {
            if (!totals.attack_total) return "";
            const errorsCombined = attackErrorsCombinedMatch
                ? totals.attack_errors_combined
                : (totals.attack_errors ?? 0) + (totals.attack_blocked ?? 0);
            return formatPercent(((totals.attack_kills - errorsCombined) / totals.attack_total) * 100);
        }

        // A team totals row is authoritative: a null there means unavailable, never a player sum.
        if (hasTeamTotalRow && fieldName in teamTotals) {
            const teamValue = teamTotals[fieldName];
            if (teamValue == null) return <UnknownStat />;
            if (fieldName === "plus_minus") return formatPlusMinus(teamValue);
            return PERCENT_FIELDS.has(fieldName) ? formatPercent(teamValue) : formatStat(teamValue);
        }
        if (fieldName === "attack_efficiency") return <UnknownStat />;
        if (isStatUnavailable(fieldName, unavailableStats)) return <UnknownStat />;

        const value = totals[fieldName];
        if (value === undefined) return "-";

        if (fieldName === "reception_positive_pct") {
            if (!totals.reception_total) return "";
            return formatPercent((receptionPositiveCount / totals.reception_total) * 100);
        }

        if (fieldName === "reception_excellent_pct") {
            if (!totals.reception_total) return "";
            return formatPercent((receptionExcellentCount / totals.reception_total) * 100);
        }

        if (fieldName === "attack_kill_pct") {
            if (!totals.attack_total) return "";
            return formatPercent((totals.attack_kills / totals.attack_total) * 100);
        }

        if (fieldName === "plus_minus") return formatPlusMinus(value);
        return formatStat(value);
    };

    return (
        <div className="text-slate-900">
            <div className="mx-auto max-w-7xl px-6 py-10">
                {/* Match Header */}
                <div className="relative rounded-2xl text-white">
                    <div className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-6 px-8 pb-6 pt-8">
                        <div className="justify-self-start text-center">
                            <div className="text-[4.5rem] leading-none drop-shadow-lg md:text-[7rem]">
                                {getCountryFlag("Estonia")}
                            </div>
                            <p className="mt-3 text-lg font-bold uppercase tracking-wide">{estoniaLabel}</p>
                        </div>

                        <div className="min-w-0 text-center">
                            {competition && (
                                <p className="text-sm font-semibold uppercase tracking-widest text-sky-200">
                                    {competition}
                                </p>
                            )}
                            {match.notes && <p className="mt-1 text-xs text-slate-300">{match.notes}</p>}

                            <h1 className="font-display mt-1 text-7xl leading-none">
                                {match.estonia_sets}–{match.opponent_sets}
                            </h1>

                            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                                {officialSets.map((set) => (
                                    <span
                                        key={set.set_number}
                                        className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-sm text-white"
                                    >
                                        {formatSetScore(set)}
                                    </span>
                                ))}
                            </div>

                            {additionalSets.length > 0 && (
                                <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                                    {additionalSets.map((set) => (
                                        <span
                                            key={set.set_number}
                                            className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 font-mono text-sm text-amber-200"
                                        >
                                            {formatSetScore(set)}
                                        </span>
                                    ))}
                                </div>
                            )}

                            {unavailableStats.size > 0 && (
                                <p className="mt-3 text-xs font-semibold text-amber-300">
                                    {t("matches.partialStatisticsNotice")}
                                </p>
                            )}
                        </div>

                        <div className="justify-self-end text-center">
                            {data.opponentLogoUrl ? (
                                <img
                                    src={data.opponentLogoUrl}
                                    alt={opponent}
                                    className="mx-auto h-[4.5rem] w-auto object-contain drop-shadow-lg md:h-[7rem]"
                                />
                            ) : (
                                <div className="text-[4.5rem] leading-none drop-shadow-lg md:text-[7rem]">
                                    {getCountryFlag(match.opponent_en ?? match.opponent)}
                                </div>
                            )}
                            <p className="mt-3 text-lg font-bold uppercase tracking-wide">{opponent}</p>
                        </div>
                    </div>

                    <div className="relative flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-b-2xl border-t border-white/10 bg-black/20 px-8 py-4 text-sm text-slate-200">
                        <span className="inline-flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-sky-300" aria-hidden="true" />
                            {new Date(match.match_date).toLocaleDateString(currentLanguage === "et" ? "et-EE" : "en-GB", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                            })}
                        </span>

                        {city && (
                            <span className="inline-flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-sky-300" aria-hidden="true" />
                                {city}
                            </span>
                        )}

                        {totalMinutes > 0 && (
                            <span className="inline-flex items-center gap-2">
                                <Clock className="h-4 w-4 text-sky-300" aria-hidden="true" />
                                {totalMinutes} min
                            </span>
                        )}

                        {sourceUrl ? (
                            <a
                                href={sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-[#3988E9] hover:text-white"
                            >
                                <BarChart3 className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" />
                                {t("matches.statsLink")}
                                <ExternalLink className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" />
                            </a>
                        ) : (
                            <span className="inline-flex items-center gap-2 text-slate-400">
                                <BarChart3 className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" />
                                {t("matches.statsLink")}: N/A
                            </span>
                        )}

                        {matchSources.length === 1 && (
                            <a
                                href={matchSources[0].url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-[#3988E9] hover:text-white"
                            >
                                <Newspaper className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" />
                                {t("matches.newsLink")}
                                <ExternalLink className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" />
                            </a>
                        )}

                        {matchSources.length > 1 && (
                            <details className="group relative">
                                <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-[#3988E9] hover:text-white">
                                    <Newspaper className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" />
                                    {t("matches.newsLink")}
                                    <ChevronDown
                                        className="h-6 w-6 shrink-0 transition-transform group-open:rotate-180"
                                        strokeWidth={2}
                                        aria-hidden="true"
                                    />
                                </summary>
                                <div className="absolute left-1/2 z-50 mt-2 min-w-40 -translate-x-1/2 rounded-lg border border-white/15 bg-[#0b1f3a] py-1 shadow-lg">
                                    {matchSources.map((source) => (
                                        <a
                                            key={source.number}
                                            href={source.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-2 whitespace-nowrap px-4 py-2 text-[#3988E9] hover:bg-white/10 hover:text-white"
                                        >
                                            {t("matches.sourceNumber", { number: source.number })}
                                            <ExternalLink className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" />
                                        </a>
                                    ))}
                                </div>
                            </details>
                        )}
                    </div>
                </div>

                {showStatsToggle && (
                    <div className="mt-4 flex justify-center">
                        <div className="inline-flex overflow-hidden rounded-lg border border-white/15 bg-[#0b1f3a] text-xs font-semibold uppercase tracking-wide text-slate-200 shadow-sm">
                            <button
                                onClick={() => setStatsMode("official")}
                                className={
                                    statsMode === "official"
                                        ? "w-64 bg-[#3988E9] px-3 py-2.5 text-center text-white"
                                        : "w-64 px-3 py-2.5 text-center hover:bg-white/10"
                                }
                            >
                                {t("matches.statsMode.official")}
                            </button>
                            <button
                                onClick={() => setStatsMode("all")}
                                className={
                                    statsMode === "all"
                                        ? "w-64 bg-[#3988E9] px-3 py-2.5 text-center text-white"
                                        : "w-64 px-3 py-2.5 text-center hover:bg-white/10"
                                }
                            >
                                {t("matches.statsMode.all")}
                            </button>
                        </div>
                    </div>
                )}

                {/* Statistics Table */}
                <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                    <table className="w-full min-w-[56rem] border-collapse">
                        <colgroup>
                            <col className="w-px" />
                            <col className="w-px" />
                            {setColumns.map((set) => (
                                <col key={`set-col-${set}`} className="w-px" />
                            ))}
                            {Array.from({ length: flexibleColumnCount }, (_, idx) => (
                                <col key={`flex-col-${idx}`} style={{ width: `${100 / flexibleColumnCount}%` }} />
                            ))}
                        </colgroup>
                        <thead>
                            {/* Section Headers */}
                            <tr className="border-b-2 border-slate-300 bg-slate-50">
                                <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600 border-r border-slate-200">
                                    #
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600 border-r border-slate-200">
                                    {t("matches.statsTable.player")}
                                </th>
                                <th className="px-2 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-600 border-r-2 border-slate-300 whitespace-nowrap">
                                    POS
                                </th>

                                {/* Sets Section */}
                                <th
                                    colSpan={5}
                                    className="border-r-2 border-slate-300 px-4 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.sets")}
                                </th>

                                {/* Points Section */}
                                <th
                                    colSpan={3}
                                    className="border-r-2 border-slate-300 px-4 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.points")}
                                </th>

                                {/* Serve Section */}
                                <th
                                    colSpan={3}
                                    className="border-r-2 border-slate-300 px-4 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.serve")}
                                </th>

                                {/* Reception Section */}
                                <th
                                    colSpan={4}
                                    className="border-r-2 border-slate-300 px-4 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.reception")}
                                </th>

                                {/* Attack Section */}
                                <th
                                    colSpan={6}
                                    className="border-r-2 border-slate-300 px-4 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.attack")}
                                </th>

                                {/* Block Section */}
                                <th
                                    colSpan={1}
                                    className="px-4 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.block")}
                                </th>
                            </tr>

                            {/* Column Headers */}
                            <tr className="border-b-2 border-slate-300 bg-slate-50">
                                <th className="border-r border-slate-200 px-4 py-1 text-center text-[10px] font-semibold text-slate-600" />
                                <th className="border-r border-slate-200 px-4 py-1 text-left text-[10px] font-semibold text-slate-600" />
                                <th className="border-r-2 border-slate-300 px-4 py-1 text-left text-[10px] font-semibold text-slate-600" />

                                {/* Set columns */}
                                {setColumns.map((set, idx) => (
                                    <th
                                        key={`set-${set}`}
                                        className={`px-2 py-1 text-center text-[10px] font-semibold text-slate-600 ${idx === setColumns.length - 1 ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                    >
                                        {set}
                                    </th>
                                ))}

                                {/* Points columns */}
                                {statColumns.map((col, idx) => (
                                    <th
                                        key={col.field}
                                        className={`px-2 py-1 text-center text-[10px] font-semibold text-slate-600 ${idx === statColumns.length - 1
                                                ? "border-r-2 border-slate-300"
                                                : "border-r border-slate-200"
                                            }`}
                                    >
                                        {col.label}
                                    </th>
                                ))}

                                {/* Serve columns */}
                                {serveColumns.map((col) => (
                                    <th
                                        key={col.field}
                                        className={`px-2 py-1 text-center text-[10px] font-semibold text-slate-600 border-r-2 border-slate-300`}
                                    >
                                        {col.label}
                                    </th>
                                ))}

                                {/* Reception columns */}
                                {receptionColumns.map((col) => (
                                    <th
                                        key={col.field}
                                        className={`px-2 py-1 text-center text-[10px] font-semibold text-slate-600 border-r-2 border-slate-300`}
                                    >
                                        {col.label}
                                    </th>
                                ))}

                                {/* Attack columns */}
                                {attackColumns.map((col) => (
                                    <th
                                        key={col.field}
                                        colSpan={col.span}
                                        className={`px-2 py-1 text-center text-[10px] font-semibold text-slate-600 border-r-2 border-slate-300`}
                                    >
                                        {col.label}
                                    </th>
                                ))}

                                {/* Block columns */}
                                {blockColumns.map((col) => (
                                    <th
                                        key={col.field}
                                        className="px-2 py-1 text-center text-[10px] font-semibold text-slate-600"
                                    >
                                        {col.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {/* Player Rows */}
                            {players.map((player, idx) => {
                                const statsRows = player.player_match_stats ?? [];
                                const statsRow = pickStatsRowForScope<any>(
                                    statsRows,
                                    match,
                                    statsMode === "official" ? "official" : "all",
                                );
                                // Position in this match (not the usual one) decides the libero rules.
                                const stats = {
                                    ...(statsRow ?? {}),
                                    player_position_in_match: player.player_position_in_match,
                                };

                                return (
                                    <tr
                                        key={player.appearance_id}
                                        className={idx % 2 === 0 ? "bg-white [&_.zero-stat]:text-white" : "bg-slate-50 [&_.zero-stat]:text-slate-50"}
                                    >
                                        <td className="border-r border-slate-200 px-4 py-3 text-center font-bold text-slate-900">
                                            {player.shirt_number || "—"}
                                        </td>
                                        <td className="whitespace-nowrap border-r border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-900">
                                            <a
                                                href={playerPath(source, player.player_id)}
                                                className="hover:text-estonia-blue hover:underline"
                                            >
                                                {getPlayerFullName(player)}
                                            </a>
                                            {player.player_position_in_match === "LIB" ? " (L)" : ""}
                                        </td>
                                        <td className="whitespace-nowrap border-r-2 border-slate-300 px-2 py-3 text-center text-sm text-slate-700">
                                            {formatPlayerPositions(player)}
                                        </td>

                                        {hasAnyPlayerStats ? (
                                            <>
                                        {/* Set appearances - showing if they played that set */}
                                        {setColumns.map((set, idx) => (
                                            <td
                                                key={`set-${set}`}
                                                className={`px-2 py-3 text-center text-sm text-slate-700 ${idx === setColumns.length - 1 ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                            >
                                                {getSetPosition(stats, set)}
                                            </td>
                                        ))}

                                        {/* Points Stats */}
                                        {statColumns.map((col, idx) => (
                                            <td
                                                key={col.field}
                                                className={`px-2 py-3 text-center text-sm text-slate-700 ${idx === statColumns.length - 1
                                                        ? "border-r-2 border-slate-300"
                                                        : "border-r border-slate-200"
                                                    }`}
                                            >
                                                {stats ? renderPlayerStat(col.field, stats) : <UnknownStat />}
                                            </td>
                                        ))}

                                        {/* Serve Stats */}
                                        {serveColumns.map((col) => (
                                            <td
                                                key={col.field}
                                                className={`px-2 py-3 text-center text-sm text-slate-700 ${col === serveColumns[serveColumns.length - 1] ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                            >
                                                {stats ? renderPlayerStat(col.field, stats) : <UnknownStat />}
                                            </td>
                                        ))}

                                        {/* Reception Stats */}
                                        {receptionColumns.map((col) => (
                                            <td
                                                key={col.field}
                                                className={`px-2 py-3 text-center text-sm text-slate-700 ${col === receptionColumns[receptionColumns.length - 1] ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                            >
                                                {stats ? renderPlayerStat(col.field, stats) : <UnknownStat />}
                                            </td>
                                        ))}

                                        {/* Attack Stats */}
                                        {attackColumns.map((col) => (
                                            <td
                                                key={col.field}
                                                colSpan={col.span}
                                                className={`px-2 py-3 text-center text-sm text-slate-700 ${col === attackColumns[attackColumns.length - 1] ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                            >
                                                {stats ? renderPlayerStat(col.field, stats) : <UnknownStat />}
                                            </td>
                                        ))}

                                        {/* Block Stats */}
                                        {blockColumns.map((col) => (
                                            <td key={col.field} className="px-2 py-3 text-center text-sm text-slate-700">
                                                {stats ? renderPlayerStat(col.field, stats) : <UnknownStat />}
                                            </td>
                                        ))}
                                            </>
                                        ) : idx === 0 ? (
                                            <td
                                                rowSpan={noStatsRowSpan}
                                                colSpan={statFieldCount}
                                                className="px-2 py-3 text-center text-sm italic text-slate-500"
                                            >
                                                {t("matches.noStatistics")}
                                            </td>
                                        ) : null}
                                    </tr>
                                );
                            })}

                            {/* Totals Row */}
                            <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                                <td className="border-r border-slate-200 px-4 py-3 text-center text-slate-900">
                                    Σ
                                </td>
                                <td className="border-r border-slate-200 px-4 py-3 text-left text-slate-900">
                                    TOTALS
                                </td>
                                <td className="border-r-2 border-slate-300 px-2 py-3 text-center text-slate-900"></td>

                                {!totalsUnderNote && (
                                    <>
                                {/* Set totals - not applicable */}
                                {setColumns.map((set, idx) => (
                                    <td
                                        key={`set-total-${set}`}
                                        className={`px-2 py-3 text-center text-sm text-slate-700 ${idx === setColumns.length - 1 ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                    ></td>
                                ))}

                                {/* Points totals */}
                                {statColumns.map((col, idx) => (
                                    <td
                                        key={`total-${col.field}`}
                                        className={`px-2 py-3 text-center text-sm text-slate-900 ${idx === statColumns.length - 1
                                                ? "border-r-2 border-slate-300"
                                                : "border-r border-slate-200"
                                            }`}
                                    >
                                        {getStatValue(col.field)}
                                    </td>
                                ))}

                                {/* Serve totals */}
                                {serveColumns.map((col) => (
                                    <td
                                        key={`total-${col.field}`}
                                        className={`px-2 py-3 text-center text-sm text-slate-900 ${col === serveColumns[serveColumns.length - 1] ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                    >
                                        {getStatValue(col.field)}
                                    </td>
                                ))}

                                {/* Reception totals */}
                                {receptionColumns.map((col) => (
                                    <td
                                        key={`total-${col.field}`}
                                        className={`px-2 py-3 text-center text-sm text-slate-900 ${col === receptionColumns[receptionColumns.length - 1] ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                    >
                                        {getStatValue(col.field)}
                                    </td>
                                ))}

                                {/* Attack totals */}
                                {attackColumns.map((col) => (
                                    <td
                                        key={`total-${col.field}`}
                                        colSpan={col.span}
                                        className={`px-2 py-3 text-center text-sm text-slate-900 ${col === attackColumns[attackColumns.length - 1] ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                    >
                                        {getStatValue(col.field)}
                                    </td>
                                ))}

                                {/* Block totals */}
                                {blockColumns.map((col) => (
                                    <td
                                        key={`total-${col.field}`}
                                        className="px-2 py-3 text-center text-sm text-slate-900"
                                    >
                                        {getStatValue(col.field)}
                                    </td>
                                ))}
                                    </>
                                )}
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

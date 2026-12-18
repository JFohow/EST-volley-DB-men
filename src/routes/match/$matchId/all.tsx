import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getAttackErrorsCombined, hasCombinedAttackErrors } from "@/lib/attack-errors";
import { getCountryFlag } from "@/lib/country-flags";
import { getLastNameForMatch, matchOptions } from "@/lib/match-stats.queries";
import { playerPath, type DataSource } from "@/lib/data-source";
import { UnknownStat } from "@/components/unknown-stat";
import { getUnavailableStatSet, isStatBaseZero, isStatUnavailable } from "@/lib/match-unavailable-stats";
import { bySetNumber, formatSetScore } from "@/lib/set-scores";
import { getMatchSources, getStatsUrl } from "@/lib/match-sources";
import { useTranslation } from "react-i18next";
import { type ReactNode } from "react";

export const Route = createFileRoute("/match/$matchId/all")({
    loader: ({ context, params }) =>
        context.queryClient.ensureQueryData(matchOptions(Number(params.matchId))),

    component: MatchStatsAllRoute,
});

function MatchStatsAllRoute() {
    const { matchId } = Route.useParams();
    return <MatchStatsAllPage matchId={Number(matchId)} />;
}

export function MatchStatsAllPage({ matchId, source = "men" }: { matchId: number; source?: DataSource }) {
    const { t, i18n } = useTranslation();

    const { data } = useSuspenseQuery(matchOptions(matchId, source));

    const match = data.match;
    const players = data.players;
    const unavailableStats = getUnavailableStatSet(match.match_unavailable_stats);
    const currentLanguage = i18n.language?.startsWith("et") ? "et" : "en";

    const opponent =
        currentLanguage === "et" ? match.opponent : (match.opponent_en ?? match.opponent);
    const competition =
        currentLanguage === "et" ? match.competition : (match.competition_en ?? match.competition);
    const city = match.city_en ?? match.city;
    const estoniaLabel = t("common.estonia");
    const sourceUrl = getStatsUrl(match);
    const matchSources = getMatchSources(match);

    const setsInOrder = [...(match.match_sets ?? [])].sort(bySetNumber);
    const officialSetScores = setsInOrder
        .filter(
            (set: { set_number: number; estonia_points: number | null; opponent_points: number | null }) =>
                set.set_number <= 5,
        )
        .map(formatSetScore)
        .join(" • ");

    const additionalSetScores = setsInOrder
        .filter(
            (set: { set_number: number; estonia_points: number | null; opponent_points: number | null }) =>
                set.set_number > 5,
        )
        .map(formatSetScore)
        .join(" • ");

    const formatStat = (value: number | null): string => {
        if (value == null) return "";
        // Zero counts are shown blank to keep the table clean; percentages use formatPercent and keep 0%.
        if (value === 0) return "";
        if (typeof value === "number") {
            if (value > 100) return Math.round(value).toString();
            return value % 1 === 0 ? Math.round(value).toString() : value.toFixed(1);
        }
        return "";
    };

    const formatPercent = (value: number | null): string => {
        if (value == null) return "";
        return `${Math.round(Number(value))}%`;
    };

    const toNumber = (value: unknown): number | null =>
        typeof value === "number" && Number.isFinite(value) ? value : null;

    const computeAttackKillPct = (stats: Record<string, unknown>): number | null => {
        const attackTotal = toNumber(stats.attack_total);
        const attackKills = toNumber(stats.attack_kills);

        if (attackTotal == null || attackTotal === 0 || attackKills == null) {
            return null;
        }

        return (attackKills / attackTotal) * 100;
    };

    const computeAttackEff = (stats: Record<string, unknown>): number | null => {
        const attackTotal = toNumber(stats.attack_total);
        const attackKills = toNumber(stats.attack_kills);
        const attackErrorsCombined = getAttackErrorsCombined(stats);

        if (
            attackTotal == null ||
            attackTotal === 0 ||
            attackKills == null ||
            attackErrorsCombined == null
        ) {
            return null;
        }

        return ((attackKills - attackErrorsCombined) / attackTotal) * 100;
    };

    const setColumns = [1, 2, 3, 4, 5];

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
    const attackErrorsCombinedMatch = hasCombinedAttackErrors(
        players.flatMap((p: any) => p.player_match_stats ?? []),
    );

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

    const hasAnyPlayerStats = players.some((p: any) => (p.player_match_stats ?? []).length > 0);
    const attackCellCount = attackColumns.reduce((count, col) => count + (col.span ?? 1), 0);
    const statFieldCount =
        setColumns.length + statColumns.length + serveColumns.length + receptionColumns.length + attackCellCount + blockColumns.length;

    // With no player stats, the note also covers the totals row (this page has no team totals row).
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

    const totalsUnderNote = !hasAnyPlayerStats;
    const noStatsRowSpan = players.length + (totalsUnderNote ? 1 : 0);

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
            const stats = player.player_match_stats?.[0];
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

    const { totals, counts, receptionPositiveCount, receptionExcellentCount } = calculateTotals();

    const renderPlayerStat = (fieldName: string, stats: Record<string, unknown> | null | undefined): ReactNode => {
        if (!stats || isStatUnavailable(fieldName, unavailableStats)) return <UnknownStat />;

        const isPercentField = fieldName.includes("pct") || fieldName === "attack_efficiency";
        let value: number | null;
        if (fieldName === "attack_kill_pct") value = computeAttackKillPct(stats);
        else if (fieldName === "attack_efficiency") value = computeAttackEff(stats);
        else value = toNumber(stats[fieldName]);

        // A dependent stat with a 0 base total stays blank; any other missing value is unknown.
        if (value == null) return isPercentField || isStatBaseZero(fieldName, stats) ? "" : <UnknownStat />;
        return isPercentField ? formatPercent(value) : formatStat(value);
    };

    const getStatValue = (fieldName: string): ReactNode => {
        if (isStatUnavailable(fieldName, unavailableStats)) return <UnknownStat />;

        const value = totals[fieldName];
        if (value === undefined) return "-";

        if (fieldName === "attack_kill_pct") {
            if (!totals.attack_total) return "";
            return formatPercent((totals.attack_kills / totals.attack_total) * 100);
        }

        if (fieldName === "attack_efficiency") {
            if (!totals.attack_total) return "";
            const errorsCombined = attackErrorsCombinedMatch
                ? totals.attack_errors_combined
                : (totals.attack_errors ?? 0) + (totals.attack_blocked ?? 0);
            return formatPercent(((totals.attack_kills - errorsCombined) / totals.attack_total) * 100);
        }

        if (fieldName === "reception_positive_pct") {
            if (!totals.reception_total) return "";
            return formatPercent((receptionPositiveCount / totals.reception_total) * 100);
        }

        if (fieldName === "reception_excellent_pct") {
            if (!totals.reception_total) return "";
            return formatPercent((receptionExcellentCount / totals.reception_total) * 100);
        }

        if (fieldName.includes("pct")) {
            const count = counts[fieldName] || 1;
            return formatStat(value / Math.max(count, 1));
        }

        return formatStat(value);
    };

    return (
        <div className="text-slate-900">
            <div className="mx-auto max-w-7xl px-6 py-10">
                <div className="p-8 text-white">
                    <div className="flex items-center justify-between gap-6">
                        <div className="flex-shrink-0">
                            <div className="text-[5rem] leading-none">{getCountryFlag("Estonia")}</div>
                            <p className="mt-2 text-center text-base font-semibold text-white/90">
                                {estoniaLabel}
                            </p>
                        </div>

                        <div className="flex-1 text-center">
                            <h1 className="font-display text-4xl uppercase italic">
                                {match.estonia_sets}–{match.opponent_sets}
                            </h1>

                            {officialSetScores && (
                                <div className="mt-2 text-sm font-mono text-white/90">{officialSetScores}</div>
                            )}

                            {unavailableStats.size > 0 && (
                                <p className="mt-1 text-xs font-semibold text-amber-300">
                                    {t("matches.partialStatisticsNotice")}
                                </p>
                            )}

                            {additionalSetScores && (
                                <div className="mt-1 text-xs italic text-amber-300">+ {additionalSetScores}</div>
                            )}

                            <p className="mt-4 text-sm font-semibold text-white/90">
                                {new Date(match.match_date).toLocaleDateString("en-GB", {
                                    day: "2-digit",
                                    month: "long",
                                    year: "numeric",
                                })}
                            </p>

                            <p className="mt-2 text-sm text-white/70">{competition}</p>

                            {city && <p className="text-sm text-white/60">📍 {city}</p>}

                            {officialSetScores && (
                                <div className="mt-4 text-sm font-mono text-white/90">{officialSetScores}</div>
                            )}

                            {
                                <div className="mt-3 text-xs">
                                    {sourceUrl ? (
                                        <a
                                            href={sourceUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center text-sky-300 hover:text-white"
                                        >
                                            📊 {t("matches.sourceLink")}
                                            <span className="ml-1">↗</span>
                                        </a>
                                    ) : (
                                        <span className="inline-flex items-center text-white/60">
                                            📊 {t("matches.sourceLink")}: N/A
                                        </span>
                                    )}
                                    {matchSources.length > 0 && (
                                        <div className="mt-1 text-white/70">
                                            {t("matches.sourcesLabel")}{" "}
                                            {matchSources.map((source, index) => (
                                                <span key={source.number}>
                                                    {index > 0 && " "}
                                                    <a
                                                        href={source.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-sky-300 hover:text-white"
                                                    >
                                                        [{source.number}]
                                                    </a>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            }

                            {additionalSetScores && (
                                <div className="mt-2 text-xs italic text-amber-600">+ {additionalSetScores}</div>
                            )}
                        </div>

                        <div className="flex-shrink-0 text-center">
                            <div className="text-[5rem] leading-none">{getCountryFlag(opponent)}</div>
                            <p className="mt-2 text-center text-base font-semibold text-slate-700 uppercase">
                                {opponent}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="mt-8 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="border-b-2 border-slate-300 bg-slate-50">
                                <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600 border-r border-slate-200">
                                    #
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600 border-r-2 border-slate-300">
                                    {t("matches.statsTable.player")}
                                </th>
                                <th className="px-2 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-600 border-r-2 border-slate-300 whitespace-nowrap">
                                    POS
                                </th>
                                <th
                                    colSpan={5}
                                    className="border-r-2 border-slate-300 px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.sets")}
                                </th>
                                <th
                                    colSpan={3}
                                    className="border-r-2 border-slate-300 px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.points")}
                                </th>
                                <th
                                    colSpan={3}
                                    className="border-r-2 border-slate-300 px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.serve")}
                                </th>
                                <th
                                    colSpan={4}
                                    className="border-r-2 border-slate-300 px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.reception")}
                                </th>
                                <th
                                    colSpan={6}
                                    className="border-r-2 border-slate-300 px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.attack")}
                                </th>
                                <th
                                    colSpan={1}
                                    className="px-4 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
                                >
                                    {t("matches.statsTable.block")}
                                </th>
                            </tr>

                            <tr className="border-b-2 border-slate-300 bg-slate-50">
                                <th className="border-r border-slate-200 px-4 py-2 text-center text-[10px] font-semibold text-slate-600" />
                                <th className="border-r-2 border-slate-300 px-4 py-2 text-left text-[10px] font-semibold text-slate-600" />
                                <th className="border-r-2 border-slate-300 px-2 py-2 text-center text-[10px] font-semibold text-slate-600" />
                                {setColumns.map((set, idx) => (
                                    <th
                                        key={`set-${set}`}
                                        className={`px-2 py-2 text-center text-[10px] font-semibold text-slate-600 ${idx === setColumns.length - 1 ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                    >
                                        {set}
                                    </th>
                                ))}
                                {statColumns.map((col, idx) => (
                                    <th
                                        key={col.field}
                                        className={`px-2 py-2 text-center text-[10px] font-semibold text-slate-600 ${idx === statColumns.length - 1 ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                    >
                                        {col.label}
                                    </th>
                                ))}
                                {serveColumns.map((col) => (
                                    <th
                                        key={col.field}
                                        className="px-2 py-2 text-center text-[10px] font-semibold text-slate-600 border-r-2 border-slate-300"
                                    >
                                        {col.label}
                                    </th>
                                ))}
                                {receptionColumns.map((col) => (
                                    <th
                                        key={col.field}
                                        className="px-2 py-2 text-center text-[10px] font-semibold text-slate-600 border-r-2 border-slate-300"
                                    >
                                        {col.label}
                                    </th>
                                ))}
                                {attackColumns.map((col) => (
                                    <th
                                        key={col.field}
                                        colSpan={col.span}
                                        className="px-2 py-2 text-center text-[10px] font-semibold text-slate-600 border-r-2 border-slate-300"
                                    >
                                        {col.label}
                                    </th>
                                ))}
                                {blockColumns.map((col) => (
                                    <th
                                        key={col.field}
                                        className="px-2 py-2 text-center text-[10px] font-semibold text-slate-600"
                                    >
                                        {col.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {players.map((player, idx) => {
                                const stats = player.player_match_stats?.[0];

                                return (
                                    <tr
                                        key={player.appearance_id}
                                        className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}
                                    >
                                        <td className="border-r border-slate-200 px-4 py-3 text-center font-bold text-slate-900">
                                            {player.shirt_number || "—"}
                                        </td>
                                        <td className="border-r-2 border-slate-300 px-4 py-3 text-left text-sm font-medium text-slate-900">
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
                                        {setColumns.map((set, idx) => (
                                            <td
                                                key={`set-${set}`}
                                                className={`px-2 py-3 text-center text-sm text-slate-700 ${idx === setColumns.length - 1 ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                            >
                                                {(player as unknown as Record<string, string | null | undefined>)[
                                                    `set${set}_position`
                                                ] ?? ""}
                                            </td>
                                        ))}
                                        {statColumns.map((col, idx) => (
                                            <td
                                                key={col.field}
                                                className={`px-2 py-3 text-center text-sm text-slate-700 ${idx === statColumns.length - 1 ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                            >
                                                {stats ? renderPlayerStat(col.field, stats) : <UnknownStat />}
                                            </td>
                                        ))}
                                        {serveColumns.map((col) => (
                                            <td
                                                key={col.field}
                                                className="px-2 py-3 text-center text-sm text-slate-700 border-r-2 border-slate-300"
                                            >
                                                {stats ? renderPlayerStat(col.field, stats) : <UnknownStat />}
                                            </td>
                                        ))}
                                        {receptionColumns.map((col) => (
                                            <td
                                                key={col.field}
                                                className="px-2 py-3 text-center text-sm text-slate-700 border-r-2 border-slate-300"
                                            >
                                                {stats ? renderPlayerStat(col.field, stats) : <UnknownStat />}
                                            </td>
                                        ))}
                                        {attackColumns.map((col) => (
                                            <td
                                                key={col.field}
                                                colSpan={col.span}
                                                className="px-2 py-3 text-center text-sm text-slate-700 border-r-2 border-slate-300"
                                            >
                                                {stats ? renderPlayerStat(col.field, stats) : <UnknownStat />}
                                            </td>
                                        ))}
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

                            <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                                <td className="border-r border-slate-200 px-4 py-3 text-center text-slate-900">
                                    Σ
                                </td>
                                <td className="border-r-2 border-slate-300 px-4 py-3 text-left text-slate-900">
                                    TOTALS
                                </td>
                                <td className="border-r-2 border-slate-300 px-2 py-3" />
                                {!totalsUnderNote && (
                                    <>
                                {setColumns.map((set, idx) => (
                                    <td
                                        key={`set-total-${set}`}
                                        className={`px-2 py-3 text-center text-sm text-slate-700 ${idx === setColumns.length - 1 ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                    >
                                        —
                                    </td>
                                ))}
                                {statColumns.map((col, idx) => (
                                    <td
                                        key={`total-${col.field}`}
                                        className={`px-2 py-3 text-center text-sm text-slate-900 ${idx === statColumns.length - 1 ? "border-r-2 border-slate-300" : "border-r border-slate-200"}`}
                                    >
                                        {getStatValue(col.field)}
                                    </td>
                                ))}
                                {serveColumns.map((col) => (
                                    <td
                                        key={`total-${col.field}`}
                                        className="px-2 py-3 text-center text-sm text-slate-900 border-r-2 border-slate-300"
                                    >
                                        {getStatValue(col.field)}
                                    </td>
                                ))}
                                {receptionColumns.map((col) => (
                                    <td
                                        key={`total-${col.field}`}
                                        className="px-2 py-3 text-center text-sm text-slate-900 border-r-2 border-slate-300"
                                    >
                                        {getStatValue(col.field)}
                                    </td>
                                ))}
                                {attackColumns.map((col) => (
                                    <td
                                        key={`total-${col.field}`}
                                        colSpan={col.span}
                                        className="px-2 py-3 text-center text-sm text-slate-900 border-r-2 border-slate-300"
                                    >
                                        {getStatValue(col.field)}
                                    </td>
                                ))}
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

import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarDays, Flag } from "lucide-react";
import { getCountryFlag } from "@/lib/country-flags";
import { coachOptions, type CoachPageData, type CoachSource } from "@/lib/coaches.queries";

const INFO_ICON_CLASS = "h-4 w-4 shrink-0 text-[#3988E9]";

export const Route = createFileRoute("/coaches/$coachId")({
    component: CoachPageRoute,
});

function CoachPageRoute() {
    const { coachId } = Route.useParams();
    return <CoachPage coachId={Number(coachId)} />;
}

export function CoachPage({ coachId, source = "men" }: { coachId: number; source?: CoachSource }) {
    const { t, i18n } = useTranslation();

    const { data } = useSuspenseQuery(
        coachOptions(coachId, source)
    );

    if (!data) {
        return null;
    }

    const coach = data.coach;
    const matches = data.matches;
    const currentLanguage = i18n.language?.startsWith("et") ? "et" : "en";
    const [matchMode, setMatchMode] = useState<"official" | "competitive" | "nonOfficial" | "all">("official");

    const formatDate = (dateString: string | null): string => {
        if (!dateString) return "-";
        const [year, month, day] = dateString.slice(0, 10).split("-");
        return `${day}.${month}.${year}`;
    };

    const calculateAge = (birthDate: string | null, endDate: string | null): number | null => {
        if (!birthDate) return null;
        const [birthYear, birthMonth, birthDay] = birthDate.slice(0, 10).split("-").map(Number);
        const [endYear, endMonth, endDay] = endDate
            ? endDate.slice(0, 10).split("-").map(Number)
            : (() => {
                const now = new Date();
                return [now.getFullYear(), now.getMonth() + 1, now.getDate()];
            })();
        let age = endYear - birthYear;
        if (endMonth < birthMonth || (endMonth === birthMonth && endDay < birthDay)) {
            age--;
        }
        return age;
    };

    const age = calculateAge(coach.birth_date, coach.date_of_death ?? null);

    const getMatchType = (match: typeof matches[number]): "VM" | "AM" | "MAM" | null => {
        if (match.vm) return "VM";
        if (match.am) return "AM";
        if (match.mam) return "MAM";
        return null;
    };

    const getResultStyle = (match: typeof matches[number]): string =>
        match.estonia_sets > match.opponent_sets
            ? "text-blue-400"
            : match.estonia_sets === match.opponent_sets
                ? "text-green-300"
                : "text-red-300";

    const getMatchRoute = (match: typeof matches[number]) => {
        if (source === "women") return "/women/match/$matchId";
        return getMatchType(match) === "MAM" ? "/match/$matchId/all" : "/match/$matchId";
    };

    const sortedMatches = useMemo(
        () =>
            [...matches].sort(
                (a, b) =>
                    new Date(a.match_date).getTime() -
                    new Date(b.match_date).getTime()
            ),
        [matches]
    );

    const formatPercent = (value: number): string => `${Math.round(value * 10) / 10}%`;

    const buildSummary = (
        list: CoachPageData["matches"]
    ) => {
        const wins = list.filter(
            (m) => m.estonia_sets > m.opponent_sets
        ).length;
        const losses = list.filter(
            (m) => m.estonia_sets < m.opponent_sets
        ).length;
        const winPct = list.length > 0 ? (wins / list.length) * 100 : 0;

        return {
            total: list.length,
            wins,
            losses,
            winPct,
        };
    };

    const officialMatches = matches.filter((m) => m.am);
    const competitiveMatches = matches.filter((m) => m.vm);
    const nonOfficialMatches = matches.filter((m) => m.mam);
    const allMatches = matches;

    const filteredMatches =
        matchMode === "official"
            ? officialMatches
            : matchMode === "competitive"
                ? competitiveMatches
                : matchMode === "nonOfficial"
                    ? nonOfficialMatches
                    : allMatches;

    const sortedFilteredMatches = useMemo(
        () =>
            [...filteredMatches].sort(
                (a, b) =>
                    new Date(a.match_date).getTime() -
                    new Date(b.match_date).getTime()
            ),
        [filteredMatches]
    );

    const officialSummary = buildSummary(officialMatches);
    const competitiveSummary = buildSummary(competitiveMatches);
    const nonOfficialSummary = buildSummary(nonOfficialMatches);
    const allSummary = buildSummary(allMatches);

    const dateLabel = currentLanguage === "et" ? "Kuupäev" : "Date";
    const opponentLabel = currentLanguage === "et" ? "Vastane" : "Opponent";
    const scoreLabel = currentLanguage === "et" ? "Tulemus" : "Score";
    const competitionLabel = currentLanguage === "et" ? "Võistlus" : "Competition";
    const officialGamesLabel = currentLanguage === "et" ? "Ametlikud mängud" : "Official Games";
    const competitiveGamesLabel = currentLanguage === "et" ? "Võistlusmängud" : "Competitive Games";
    const allGamesLabel = currentLanguage === "et" ? "Kõik mängud" : "All Games";
    const noMatchesLabel = currentLanguage === "et" ? "Mänge ei leitud" : "No matches found";

    return (
        <div className="text-white">
            <header className="px-4 pb-4 pt-4 text-white sm:px-6">
                <div className="mx-auto max-w-7xl">
                    <div className="grid gap-8 lg:grid-cols-[220px_1fr_auto]">
                        {coach.photo_url ? (
                            <img
                                src={coach.photo_url}
                                alt={`${coach.first_name} ${coach.last_name}`}
                                className="h-63 w-48 rounded-2xl border-2 border-white/20 object-cover"
                            />
                        ) : (
                            <div className="grid h-63 w-48 place-items-center rounded-2xl border-2 border-white/20 bg-white/10 text-5xl">
                                🏐
                            </div>
                        )}

                        <div className="lg:self-center">
                            <h1 className="text-center font-display text-4xl uppercase sm:text-5xl lg:text-left">
                                {coach.first_name} {coach.last_name}
                            </h1>

                            <div className="mt-6 space-y-4 text-white/80">
                                <div className="flex items-center gap-2">
                                    <CalendarDays className={INFO_ICON_CLASS} aria-hidden />
                                    <span>
                                        {formatDate(coach.birth_date)}
                                        {coach.date_of_death ? ` – ${formatDate(coach.date_of_death)}` : ""}
                                        {age !== null && ` (${age})`}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Flag className={INFO_ICON_CLASS} aria-hidden />
                                    <span>
                                        {(currentLanguage === "en" ? coach.nationality_en : coach.nationality) ?? "-"}
                                        {coach.nationality_en ? ` ${getCountryFlag(coach.nationality_en)}` : ""}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[760px] lg:self-start">
                            <ResultCard
                                title={officialGamesLabel}
                                total={officialSummary.total}
                                winPct={formatPercent(officialSummary.winPct)}
                            />
                            <ResultCard
                                title={competitiveGamesLabel}
                                total={competitiveSummary.total}
                                winPct={formatPercent(competitiveSummary.winPct)}
                            />
                            <ResultCard
                                title={t("players.nonOfficialMatches")}
                                total={nonOfficialSummary.total}
                                winPct={formatPercent(nonOfficialSummary.winPct)}
                            />
                            <ResultCard
                                title={allGamesLabel}
                                total={allSummary.total}
                                winPct={formatPercent(allSummary.winPct)}
                            />
                        </div>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-4 pb-8 pt-4 sm:px-6 sm:pb-10">
                <div className="mb-6 grid grid-cols-4 gap-2">
                    {(
                        [
                            { mode: "official", label: officialGamesLabel },
                            { mode: "competitive", label: competitiveGamesLabel },
                            { mode: "nonOfficial", label: t("players.nonOfficialMatches") },
                            { mode: "all", label: allGamesLabel },
                        ] as const
                    ).map(({ mode, label }) => (
                        <button
                            key={mode}
                            onClick={() => setMatchMode(mode)}
                            className={`flex h-10 items-center justify-center rounded-full border px-2 text-[11px] font-semibold uppercase tracking-[0.08em] transition sm:text-xs ${matchMode === mode
                                ? "border-estonia-blue bg-estonia-blue text-white"
                                : "border-white/35 bg-white/10 text-white hover:bg-white/20"
                                }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>

                <div className="overflow-x-auto rounded-xl border border-white/15 bg-white/5">
                    <div className="min-w-[860px]">
                        <div className="grid grid-cols-12 gap-3 border-b border-white/15 bg-white/5 px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-white/55">
                            <div className="col-span-1 text-center">#</div>
                            <div className="col-span-2">{dateLabel}</div>
                            <div className="col-span-3">{opponentLabel}</div>
                            <div className="col-span-2 text-center">{scoreLabel}</div>
                            <div className="col-span-4">{competitionLabel}</div>
                        </div>

                        {sortedFilteredMatches.length > 0 ? (
                            sortedFilteredMatches.map((match, index) => (
                                <div
                                    key={match.match_id}
                                    className="grid grid-cols-12 items-center gap-3 border-t border-white/10 px-6 py-4 hover:bg-white/10"
                                >
                                    <div className="col-span-1 text-center text-white/55">
                                        {index + 1}
                                    </div>

                                    <div className="col-span-2 text-white">
                                        {formatDate(match.match_date)}
                                    </div>

                                    <div className="col-span-3 text-white">
                                        {currentLanguage === "et" ? match.opponent : match.opponent_en ?? match.opponent}
                                    </div>

                                    <div className="col-span-2 text-center">
                                        <Link
                                            to={getMatchRoute(match)}
                                            params={{
                                                matchId: String(match.match_id),
                                            }}
                                            className={`font-semibold hover:underline ${getResultStyle(match)}`}
                                        >
                                            {match.estonia_sets}–{match.opponent_sets}
                                        </Link>
                                    </div>

                                    <div className="col-span-4 text-white/85">
                                        {(currentLanguage === "en" ? match.competition_en : match.competition) || "-"}
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="px-8 py-12 text-center text-white/60">
                                {noMatchesLabel}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}

function ResultCard({
    title,
    total,
    winPct,
}: {
    title: string;
    total: number;
    winPct: string;
}) {
    return (
        <div className="relative flex h-full min-h-[9.5rem] flex-col items-center justify-between overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-4 text-center shadow-lg shadow-black/20">
            <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-estonia-blue/70 to-transparent" />
            <div className="flex h-10 items-center text-xs font-bold uppercase leading-tight tracking-[0.12em] text-white/70">
                {title}
            </div>
            <div className="text-4xl font-black leading-none text-white">{total}</div>
            <div className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-white/90">{winPct}</div>
        </div>
    );
}

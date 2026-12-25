import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Fragment, type ReactNode, useMemo, useState } from "react";
import MultiSelect from "@/components/ui/multi-select";
import { formatDateDMY } from "@/lib/format-date";
import { matchPath, useDataSource } from "@/lib/data-source";
import {
    buildTriviaFilterOptions,
    buildTriviaModeData,
    triviaOptions,
    type TriviaCityRow,
    type TriviaCountryRow,
    type TriviaEra,
    type TriviaMatchDurationRow,
    type TriviaMatchLength,
    type TriviaMatchTotalRow,
    type TriviaMode,
    type TriviaAgeBasis,
    type TriviaPlayerAgeRow,
    type TriviaPlayerHeightRow,
    type TriviaSetRow,
    type TriviaShirtNumberRow,
} from "@/lib/trivia.queries";
import { useTranslation } from "react-i18next";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";
import { PlayerName } from "@/components/player-name";

export const Route = createFileRoute("/trivia")({
    head: () => ({
        meta: [
            { title: "Trivia — Estonian Men's National Team Database" },
            {
                name: "description",
                content: "Top 10 trivia lists from Estonia Men's National Volleyball match data.",
            },
        ],
    }),
    loader: ({ context }) => context.queryClient.ensureQueryData(triviaOptions()),
    component: TriviaPage,
});

type Section = {
    key: string;
    group: TriviaGroupKey;
    title: string;
    content: ReactNode;
};

type TriviaText = {
    rank: string;
    city: string;
    country: string;
    matches: string;
    won: string;
    draw: string;
    lost: string;
    wonPct: string;
    share: string;
    years: string;
    date: string;
    opponent: string;
    score: string;
    matchSets: string;
    competition: string;
    playerName: string;
    height: string;
    shirtNumber: string;
    age: string;
    ageBasis: Record<TriviaAgeBasis, string>;
    players: string;
    allPositions: string;
    estoniaPoints: string;
    opponentPoints: string;
    setScore: string;
    durationMinutes: string;
    matchType: string;
    era: string;
    eras: {
        twentyFive: string;
        twoSet: string;
        fifteen: string;
        all: string;
    };
    matchLength: string;
    setsLabel: (sets: number) => string;
    groups: Record<TriviaGroupKey, string>;
    sections: {
        country: string;
        topCities: string;
        topAbroadCities: string;
        mostEstPoints: string;
        mostOppPoints: string;
        mostTotalPoints: string;
        leastEstPoints: string;
        leastOppPoints: string;
        leastTotalPoints: string;
        highestEstoniaSets: string;
        highestOpponentSets: string;
        lowestEstoniaSets: string;
        lowestOpponentSets: string;
        shortestSetDuration: string;
        longestSetDuration: string;
        shortestMatchDuration: string;
        longestMatchDuration: string;
        tallestPlayer: string;
        shortestPlayer: string;
        shirtNumbers: string;
        youngestPlayer: string;
        oldestPlayer: string;
        oldestDebut: string;
    };
};

type TriviaGroupKey = "venue" | "matchPoints" | "setPoints" | "time" | "height" | "shirtNumbers" | "age";

export function TriviaPage() {
    const source = useDataSource();
    const { data } = useSuspenseQuery(triviaOptions(source));
    const { i18n, t } = useTranslation();
    const [mode, setMode] = useState<TriviaMode>("official");
    const [era, setEra] = useState<TriviaEra>("25");
    const [matchLength, setMatchLength] = useState<TriviaMatchLength>(5);
    const [years, setYears] = useState<string[]>([]);
    const [competitions, setCompetitions] = useState<string[]>([]);
    const [opponents, setOpponents] = useState<string[]>([]);
    const [expandedSection, setExpandedSection] = useState<string | null>(null);
    const isEstonian = i18n.language?.startsWith("et") ?? false;

    const text: TriviaText = isEstonian
        ? {
            rank: "Koht",
            city: "Linn",
            country: "Riik",
            matches: "Mänge",
            won: "Võite",
            draw: "Viike",
            lost: "Kaotusi",
            wonPct: "Võidu %",
            share: "Osakaal",
            years: "Aastad",
            date: "Kuupäev",
            opponent: "Vastane",
            score: "Skoor",
            matchSets: "Geimid",
            competition: "Võistlus",
            playerName: "Mängija",
            height: "Pikkus",
            shirtNumber: "Särginumber",
            age: "Vanus",
            ageBasis: { roster: "NIMEKIRJAS", played: "MÄNGIS" },
            players: "Mängijad",
            allPositions: "KÕIK",
            estoniaPoints: "Eesti punktid",
            opponentPoints: "Vastase punktid",
            setScore: "Geimi skoor",
            durationMinutes: "Minutid",
            matchType: "Mängu tüüp",
            era: "Vali ajastu:",
            eras: {
                twentyFive: "Geimi pikkus: 25 punkti",
                twoSet: "2-geimi-süsteem",
                fifteen: "Geimi pikkus: 15 punkti",
                all: "Kõik süsteemid",
            },
            matchLength: "Mängu pikkus",
            setsLabel: (sets) => `${sets} geimi`,
            groups: {
                venue: "MÄNGUDE TOIMUMISKOHT",
                matchPoints: "MÄNGU PUNKTIREKORDID",
                setPoints: "GEIMI PUNKTIREKORDID",
                time: "AJALISED REKORDID",
                height: "KOONDISLASTE PIKKUS",
                shirtNumbers: "MÄNGIJATE NUMBRID",
                age: "KOONDISLASTE VANUS",
            },
            sections: {
                country: "Riik",
                topCities: "Linn",
                topAbroadCities: "Linn välismaal",
                mostEstPoints: "Kõige rohkem punkte, Eesti",
                mostOppPoints: "Kõige rohkem punkte, vastane",
                mostTotalPoints: "Kõige rohkem punkte, kokku",
                leastEstPoints: "Kõige vähem punkte, Eesti",
                leastOppPoints: "Kõige vähem punkte, vastane",
                leastTotalPoints: "Kõige vähem punkte, kokku",
                highestEstoniaSets: "Kõige rohkem punkte, Eesti",
                highestOpponentSets: "Kõige rohkem punkte, vastane",
                lowestEstoniaSets: "Kõige vähem punkte, Eesti",
                lowestOpponentSets: "Kõige vähem punkte, vastane",
                shortestSetDuration: "Kõige lühem geim",
                longestSetDuration: "Kõige pikem geim",
                shortestMatchDuration: "Kõige lühem mäng",
                longestMatchDuration: "Kõige pikem mäng",
                tallestPlayer: "Kõige pikem mängija",
                shortestPlayer: "Kõige lühem mängija",
                shirtNumbers: "Särginumbrid",
                youngestPlayer: "Kõige noorem koondislane",
                oldestPlayer: "Kõige vanem koondislane",
                oldestDebut: "Kõige vanem debütant",
            },
        }
        : {
            rank: "Rank",
            city: "City",
            country: "Country",
            matches: "Matches",
            won: "Won",
            draw: "Draw",
            lost: "Lost",
            wonPct: "Won %",
            share: "Share",
            years: "Years",
            date: "Date",
            opponent: "Opponent",
            score: "Score",
            matchSets: "Sets",
            playerName: "Player",
            height: "Height",
            shirtNumber: "Shirt number",
            age: "Age",
            ageBasis: { roster: "ROSTER", played: "PLAYED" },
            players: "Players",
            allPositions: "ALL",
            competition: "Competition",
            estoniaPoints: "Estonia points",
            opponentPoints: "Opponent points",
            setScore: "Set Score",
            durationMinutes: "Minutes",
            matchType: "Match type",
            era: "Choose an era",
            eras: {
                twentyFive: "25 point era",
                twoSet: "2 set era",
                fifteen: "15 point era",
                all: "All eras",
            },
            matchLength: "Match length",
            setsLabel: (sets) => `${sets} Sets`,
            groups: {
                venue: "MATCH VENUES",
                matchPoints: "MATCH POINT RECORDS",
                setPoints: "SET POINT RECORDS",
                time: "TIME RECORDS",
                height: "PLAYER HEIGHT",
                shirtNumbers: "PLAYER NUMBERS",
                age: "PLAYER AGE",
            },
            sections: {
                country: "Country",
                topCities: "City",
                topAbroadCities: "Abroad city",
                mostEstPoints: "Most points, Estonia",
                mostOppPoints: "Most points, opponent",
                mostTotalPoints: "Most points, total",
                leastEstPoints: "Least points, Estonia",
                leastOppPoints: "Least points, opponent",
                leastTotalPoints: "Least points, total",
                highestEstoniaSets: "Most points, Estonia",
                highestOpponentSets: "Most points, opponent",
                lowestEstoniaSets: "Least points, Estonia",
                lowestOpponentSets: "Least points, opponent",
                shortestSetDuration: "Shortest set",
                longestSetDuration: "Longest set",
                shortestMatchDuration: "Shortest match",
                longestMatchDuration: "Longest match",
                tallestPlayer: "Tallest player",
                shortestPlayer: "Shortest player",
                shirtNumbers: "Shirt numbers",
                youngestPlayer: "Youngest player",
                oldestPlayer: "Oldest player",
                oldestDebut: "Oldest debutant",
            },
        };

    const filters = useMemo(
        () => ({ mode, era, matchLength, years, competitions, opponents }),
        [mode, era, matchLength, years, competitions, opponents],
    );

    const modeData = useMemo(() => buildTriviaModeData(data, filters), [data, filters]);
    const [ageBasis, setAgeBasis] = useState<TriviaAgeBasis>("roster");
    const ageData = modeData.ageRankings[ageBasis];

    const filterOptions = useMemo(
        () => buildTriviaFilterOptions(data, filters, !isEstonian),
        [data, filters, isEstonian],
    );

    const renderCitySummary = (row: TriviaCityRow | undefined): ReactNode => {
        if (!row) return "—";
        const name = isEstonian ? row.city : (row.cityEn ?? row.city);
        return (
            <span className="font-display text-xl uppercase sm:text-2xl">
                {name} • {row.count}
            </span>
        );
    };

    const renderCountrySummary = (row: TriviaCountryRow | undefined): ReactNode => {
        if (!row) return "—";
        const name = isEstonian ? row.country : (row.countryEn ?? row.country);
        return (
            <span className="font-display text-xl uppercase sm:text-2xl">
                {name} • {row.count}
            </span>
        );
    };

    const getSectionSummary = (sectionKey: string): ReactNode => {
        switch (sectionKey) {
            case "topCities":
                return renderCitySummary(modeData.topCities[0]);
            case "topAbroadCities":
                return renderCitySummary(modeData.topAbroadCities[0]);
            case "leastEstPoints": {
                const row = modeData.leastEstoniaPointsMatches[0];
                return row ? `${row.estoniaPoints}` : "—";
            }
            case "leastOppPoints": {
                const row = modeData.leastOpponentPointsMatches[0];
                return row ? `${row.opponentPoints}` : "—";
            }
            case "mostEstPoints": {
                const row = modeData.mostEstoniaPointsMatches[0];
                return row ? `${row.estoniaPoints}` : "—";
            }
            case "mostOppPoints": {
                const row = modeData.mostOpponentPointsMatches[0];
                return row ? `${row.opponentPoints}` : "—";
            }
            case "country":
                return renderCountrySummary(modeData.topCountries[0]);
            case "mostTotalPoints": {
                const row = modeData.mostTotalPointsMatches[0];
                return row ? `${row.totalPoints}` : "—";
            }
            case "leastTotalPoints": {
                const row = modeData.leastTotalPointsMatches[0];
                return row ? `${row.totalPoints}` : "—";
            }
            case "highestEstoniaSets": {
                const row = modeData.highestEstoniaSets[0];
                return row ? `${row.estoniaPoints}` : "—";
            }
            case "highestOpponentSets": {
                const row = modeData.highestOpponentSets[0];
                return row ? `${row.opponentPoints}` : "—";
            }
            case "lowestEstoniaSets": {
                const row = modeData.lowestEstoniaSets[0];
                return row ? `${row.estoniaPoints}` : "—";
            }
            case "lowestOpponentSets": {
                const row = modeData.lowestOpponentSets[0];
                return row ? `${row.opponentPoints}` : "—";
            }
            case "shortestSetDuration": {
                const row = modeData.shortestSets[0];
                return row ? formatDurationMinutes(row.setDuration) : "—";
            }
            case "longestSetDuration": {
                const row = modeData.longestSets[0];
                return row ? formatDurationMinutes(row.setDuration) : "—";
            }
            case "shortestMatchDuration": {
                const row = modeData.shortestMatches[0];
                return row ? formatDurationMinutes(row.durationMinutes) : "—";
            }
            case "longestMatchDuration": {
                const row = modeData.longestMatches[0];
                return row ? formatDurationMinutes(row.durationMinutes) : "—";
            }
            case "tallestPlayer": {
                const row = modeData.tallestPlayers[0];
                return row ? `${row.name} • ${row.heightCm} cm` : "—";
            }
            case "shortestPlayer": {
                const row = modeData.shortestPlayers[0];
                return row ? `${row.name} • ${row.heightCm} cm` : "—";
            }
            case "shirtNumbers":
                return modeData.shirtNumbers.length > 0 ? `${modeData.shirtNumbers.length}` : "—";
            case "youngestPlayer": {
                const row = ageData.youngestPlayers[0];
                return row ? `${row.name} • ${formatAge(row, isEstonian)}` : "—";
            }
            case "oldestPlayer": {
                const row = ageData.oldestPlayers[0];
                return row ? `${row.name} • ${formatAge(row, isEstonian)}` : "—";
            }
            case "oldestDebut": {
                const row = ageData.oldestDebutPlayers[0];
                return row ? `${row.name} • ${formatAge(row, isEstonian)}` : "—";
            }
            default:
                return "—";
        }
    };

    const sections: Section[] = [
        {
            key: "country",
            group: "venue",
            title: text.sections.country,
            content: <CountriesTable rows={modeData.topCountries} isEstonian={isEstonian} text={text} />,
        },
        {
            key: "topCities",
            group: "venue",
            title: text.sections.topCities,
            content: <CitiesTable rows={modeData.topCities} isEstonian={isEstonian} text={text} />,
        },
        {
            key: "topAbroadCities",
            group: "venue",
            title: text.sections.topAbroadCities,
            content: <CitiesTable rows={modeData.topAbroadCities} isEstonian={isEstonian} text={text} />,
        },
        {
            key: "mostEstPoints",
            group: "matchPoints",
            title: text.sections.mostEstPoints,
            content: (
                <MatchPointsTable
                    rows={modeData.mostEstoniaPointsMatches}
                    isEstonian={isEstonian}
                    text={text}
                    pointsKey="estoniaPoints"
                />
            ),
        },
        {
            key: "mostOppPoints",
            group: "matchPoints",
            title: text.sections.mostOppPoints,
            content: (
                <MatchPointsTable
                    rows={modeData.mostOpponentPointsMatches}
                    isEstonian={isEstonian}
                    text={text}
                    pointsKey="opponentPoints"
                />
            ),
        },
        {
            key: "mostTotalPoints",
            group: "matchPoints",
            title: text.sections.mostTotalPoints,
            content: (
                <MatchPointsTable
                    rows={modeData.mostTotalPointsMatches}
                    isEstonian={isEstonian}
                    text={text}
                    pointsKey="totalPoints"
                />
            ),
        },
        {
            key: "leastEstPoints",
            group: "matchPoints",
            title: text.sections.leastEstPoints,
            content: (
                <MatchPointsTable
                    rows={modeData.leastEstoniaPointsMatches}
                    isEstonian={isEstonian}
                    text={text}
                    pointsKey="estoniaPoints"
                />
            ),
        },
        {
            key: "leastOppPoints",
            group: "matchPoints",
            title: text.sections.leastOppPoints,
            content: (
                <MatchPointsTable
                    rows={modeData.leastOpponentPointsMatches}
                    isEstonian={isEstonian}
                    text={text}
                    pointsKey="opponentPoints"
                />
            ),
        },
        {
            key: "leastTotalPoints",
            group: "matchPoints",
            title: text.sections.leastTotalPoints,
            content: (
                <MatchPointsTable
                    rows={modeData.leastTotalPointsMatches}
                    isEstonian={isEstonian}
                    text={text}
                    pointsKey="totalPoints"
                />
            ),
        },
        {
            key: "highestEstoniaSets",
            group: "setPoints",
            title: text.sections.highestEstoniaSets,
            content: <SetsTable rows={modeData.highestEstoniaSets} isEstonian={isEstonian} text={text} />,
        },
        {
            key: "highestOpponentSets",
            group: "setPoints",
            title: text.sections.highestOpponentSets,
            content: <SetsTable rows={modeData.highestOpponentSets} isEstonian={isEstonian} text={text} />,
        },
        {
            key: "lowestEstoniaSets",
            group: "setPoints",
            title: text.sections.lowestEstoniaSets,
            content: <SetsTable rows={modeData.lowestEstoniaSets} isEstonian={isEstonian} text={text} />,
        },
        {
            key: "lowestOpponentSets",
            group: "setPoints",
            title: text.sections.lowestOpponentSets,
            content: <SetsTable rows={modeData.lowestOpponentSets} isEstonian={isEstonian} text={text} />,
        },
        {
            key: "shortestSetDuration",
            group: "time",
            title: text.sections.shortestSetDuration,
            content: (
                <SetsTable rows={modeData.shortestSets} isEstonian={isEstonian} text={text} showDuration />
            ),
        },
        {
            key: "longestSetDuration",
            group: "time",
            title: text.sections.longestSetDuration,
            content: (
                <SetsTable rows={modeData.longestSets} isEstonian={isEstonian} text={text} showDuration />
            ),
        },
        {
            key: "shortestMatchDuration",
            group: "time",
            title: text.sections.shortestMatchDuration,
            content: (
                <MatchDurationTable rows={modeData.shortestMatches} isEstonian={isEstonian} text={text} />
            ),
        },
        {
            key: "longestMatchDuration",
            group: "time",
            title: text.sections.longestMatchDuration,
            content: (
                <MatchDurationTable rows={modeData.longestMatches} isEstonian={isEstonian} text={text} />
            ),
        },
        {
            key: "tallestPlayer",
            group: "height",
            title: text.sections.tallestPlayer,
            content: <HeightTable rows={modeData.tallestPlayers} text={text} />,
        },
        {
            key: "shortestPlayer",
            group: "height",
            title: text.sections.shortestPlayer,
            content: <HeightTable rows={modeData.shortestPlayers} text={text} />,
        },
        {
            key: "shirtNumbers",
            group: "shirtNumbers",
            title: text.sections.shirtNumbers,
            content: <ShirtNumberTable rows={modeData.shirtNumbers} text={text} />,
        },
        {
            key: "youngestPlayer",
            group: "age",
            title: text.sections.youngestPlayer,
            content: <AgeTable rows={ageData.youngestPlayers} isEstonian={isEstonian} text={text} />,
        },
        {
            key: "oldestPlayer",
            group: "age",
            title: text.sections.oldestPlayer,
            content: <AgeTable rows={ageData.oldestPlayers} isEstonian={isEstonian} text={text} />,
        },
        {
            key: "oldestDebut",
            group: "age",
            title: text.sections.oldestDebut,
            content: <AgeTable rows={ageData.oldestDebutPlayers} isEstonian={isEstonian} text={text} />,
        },
    ];

    return (
        <main className="mx-auto w-full max-w-[1400px] px-6 py-4 text-slate-900">
            <div
                style={HOME_HERO_BACKGROUND}
                className="mb-4 text-white"
            >
                <div className="grid gap-5 lg:grid-cols-[minmax(0,440px)_minmax(0,440px)] lg:justify-center lg:gap-16">
                    <FilterGroup label={text.matchType}>
                        {(["official", "competitive", "nonCompetitive", "all"] as TriviaMode[]).map(
                            (currentMode) => (
                                <FilterButton
                                    key={currentMode}
                                    active={mode === currentMode}
                                    onClick={() => setMode(currentMode)}
                                >
                                    {t(`statistics.filters.${currentMode}`)}
                                </FilterButton>
                            ),
                        )}
                    </FilterGroup>

                    <FilterGroup label={text.matchLength} columns={3}>
                        {(
                            [
                                { value: 3, label: text.setsLabel(3) },
                                { value: 4, label: text.setsLabel(4) },
                                { value: 5, label: text.setsLabel(5) },
                            ] as { value: TriviaMatchLength; label: string }[]
                        ).map((option) => (
                            <FilterButton
                                key={option.value}
                                active={matchLength === option.value}
                                onClick={() => setMatchLength(option.value)}
                            >
                                {option.label}
                            </FilterButton>
                        ))}
                    </FilterGroup>
                </div>

                <div className="mt-5 grid gap-2 sm:grid-cols-3">
                    <MultiSelect
                        options={filterOptions.years.map((year) => ({ value: year, label: year }))}
                        value={years}
                        onChange={(next) => setYears(next.filter((value) => value !== "all"))}
                        placeholder={t("players.statsFilter.allYears")}
                        className="w-full"
                        align="center"
                    />
                    <MultiSelect
                        options={filterOptions.competitions}
                        value={competitions}
                        onChange={(next) => setCompetitions(next.filter((value) => value !== "all"))}
                        placeholder={t("players.statsFilter.allCompetitions")}
                        className="w-full"
                        align="center"
                    />
                    <MultiSelect
                        options={filterOptions.opponents}
                        value={opponents}
                        onChange={(next) => setOpponents(next.filter((value) => value !== "all"))}
                        placeholder={t("players.statsFilter.allOpponents")}
                        className="w-full"
                        align="center"
                    />
                </div>
            </div>

            <section className="space-y-6">
                {sections.map((section, index) => {
                    const isExpanded = expandedSection === section.key;
                    const summary = getSectionSummary(section.key);
                    const startsGroup = index === 0 || sections[index - 1].group !== section.group;

                    return (
                        <Fragment key={section.key}>
                            {startsGroup && (
                                <h3 className={`text-center font-display text-2xl uppercase tracking-wide text-white ${index === 0 ? "" : "pt-6"}`}>
                                    {text.groups[section.group]}
                                </h3>
                            )}
                        <article
                            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    setExpandedSection((current) => (current === section.key ? null : section.key))
                                }
                                className="flex w-full items-center gap-4 bg-slate-50 px-4 py-3 text-left sm:px-5"
                            >
                                <h2 className="min-w-0 flex-1 font-display text-xl uppercase text-estonia-dark sm:text-2xl">
                                    {section.title}
                                </h2>
                                <div className="min-w-0 shrink font-display text-xl uppercase text-estonia-dark sm:text-2xl">
                                    {summary}
                                </div>
                                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-slate-500 bg-white text-base font-bold text-slate-900 shadow-sm">
                                    {isExpanded ? "▴" : "▾"}
                                </span>
                            </button>
                            {isExpanded && (
                                <div className="border-t border-slate-200 p-3 sm:p-4">
                                    {section.group === "age" && (
                                        <ToggleRow
                                            options={(["roster", "played"] as const).map((basis) => ({
                                                value: basis,
                                                label: text.ageBasis[basis],
                                            }))}
                                            active={ageBasis}
                                            onSelect={setAgeBasis}
                                        />
                                    )}
                                    {(section.group === "matchPoints" || section.group === "setPoints") && (
                                        <>
                                        <p className="mb-2 text-center text-xs font-semibold text-slate-600">{text.era}</p>
                                        <ToggleRow
                                            options={[
                                                { value: "25", label: text.eras.twentyFive },
                                                ...(source === "men"
                                                    ? [{ value: "2set", label: text.eras.twoSet }]
                                                    : []),
                                                { value: "15", label: text.eras.fifteen },
                                                { value: "all", label: text.eras.all },
                                            ] as { value: TriviaEra; label: string }[]}
                                            active={era}
                                            onSelect={setEra}
                                        />
                                        </>
                                    )}
                                    {section.content}
                                </div>
                            )}
                        </article>
                        </Fragment>
                    );
                })}
            </section>
        </main>
    );
}

function FilterGroup({
    label,
    columns = 2,
    children,
}: {
    label: string;
    columns?: 2 | 3;
    children: ReactNode;
}) {
    return (
        <div className="text-center">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/60">{label}</div>
            <div
                className={`mx-auto grid w-full max-w-[440px] gap-2 ${columns === 3 ? "grid-cols-3" : "grid-cols-2"}`}
            >
                {children}
            </div>
        </div>
    );
}

function ToggleRow<T extends string | number>({
    options,
    active,
    onSelect,
}: {
    options: { value: T; label: string }[];
    active: T;
    onSelect: (value: T) => void;
}) {
    return (
        <div className="mb-4 flex flex-wrap justify-center gap-2">
            {options.map((option) => (
                <button
                    key={String(option.value)}
                    type="button"
                    onClick={() => onSelect(option.value)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] transition ${active === option.value
                        ? "border-estonia-blue bg-estonia-blue text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                        }`}
                >
                    {option.label}
                </button>
            ))}
        </div>
    );
}

function FilterButton({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`min-h-10 w-full rounded-md border px-2 py-2 text-xs font-semibold uppercase leading-tight tracking-[0.12em] break-words transition ${
                active
                    ? "border-estonia-blue bg-estonia-blue text-white"
                    : "border-white/30 bg-white/10 text-white/90 hover:bg-white/20"
            }`}
        >
            {children}
        </button>
    );
}

function getScoreStyle(estoniaScore: number, opponentScore: number): string {
    if (estoniaScore > opponentScore) return "text-estonia-blue";
    if (estoniaScore < opponentScore) return "text-red-700";
    return "text-green-700";
}

function CitiesTable({
    rows,
    isEstonian,
    text,
}: {
    rows: TriviaCityRow[];
    isEstonian: boolean;
    text: TriviaText;
}) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full table-fixed border-collapse text-sm">
                <colgroup>
                    <col className="w-[12%]" />
                    <col className="w-[28%]" />
                    <col className="w-[12%]" />
                    <col className="w-[12%]" />
                    <col className="w-[12%]" />
                    <col className="w-[12%]" />
                    <col className="w-[12%]" />
                </colgroup>
                <thead className="bg-slate-50">
                    <tr className="text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                        <th className="px-3 py-3 text-center">{text.rank}</th>
                        <th className="px-3 py-3">{text.city}</th>
                        <th className="px-3 py-3 text-center">{text.matches}</th>
                        <th className="px-3 py-3 text-center">{text.won}</th>
                        <th className="px-3 py-3 text-center">{text.draw}</th>
                        <th className="px-3 py-3 text-center">{text.lost}</th>
                        <th className="px-3 py-3 text-center">{text.wonPct}</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => {
                        const city = isEstonian ? row.city : (row.cityEn ?? row.city);
                        return (
                            <tr
                                key={`${row.city}-${index}`}
                                className="border-b border-slate-100 last:border-b-0"
                            >
                                <td className="px-2 py-2 text-center font-semibold text-slate-500">{index + 1}</td>
                                <td className="px-3 py-2 font-semibold text-estonia-dark">{city}</td>
                                <td className="px-2 py-2 text-center font-semibold text-estonia-dark">
                                    {row.count}
                                </td>
                                <td className="px-2 py-2 text-center text-slate-700">{row.won}</td>
                                <td className="px-2 py-2 text-center text-slate-700">{row.draw}</td>
                                <td className="px-2 py-2 text-center text-slate-700">{row.lost}</td>
                                <td className="px-2 py-2 text-center font-semibold text-estonia-dark">
                                    {row.wonPct.toFixed(1)}%
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function CountriesTable({
    rows,
    isEstonian,
    text,
}: {
    rows: TriviaCountryRow[];
    isEstonian: boolean;
    text: TriviaText;
}) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full table-fixed border-collapse text-sm">
                <colgroup>
                    <col className="w-[12%]" />
                    <col className="w-[28%]" />
                    <col className="w-[12%]" />
                    <col className="w-[12%]" />
                    <col className="w-[12%]" />
                    <col className="w-[12%]" />
                    <col className="w-[12%]" />
                </colgroup>
                <thead className="bg-slate-50">
                    <tr className="text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                        <th className="px-3 py-3 text-center">{text.rank}</th>
                        <th className="px-3 py-3">{text.country}</th>
                        <th className="px-3 py-3 text-center">{text.matches}</th>
                        <th className="px-3 py-3 text-center">{text.won}</th>
                        <th className="px-3 py-3 text-center">{text.draw}</th>
                        <th className="px-3 py-3 text-center">{text.lost}</th>
                        <th className="px-3 py-3 text-center">{text.wonPct}</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => {
                        const country = isEstonian ? row.country : (row.countryEn ?? row.country);
                        return (
                            <tr
                                key={`${row.country}-${index}`}
                                className="border-b border-slate-100 last:border-b-0"
                            >
                                <td className="px-2 py-2 text-center font-semibold text-slate-500">{index + 1}</td>
                                <td className="px-3 py-2 font-semibold text-estonia-dark">{country}</td>
                                <td className="px-2 py-2 text-center font-semibold text-estonia-dark">
                                    {row.count}
                                </td>
                                <td className="px-2 py-2 text-center text-slate-700">{row.won}</td>
                                <td className="px-2 py-2 text-center text-slate-700">{row.draw}</td>
                                <td className="px-2 py-2 text-center text-slate-700">{row.lost}</td>
                                <td className="px-2 py-2 text-center font-semibold text-estonia-dark">
                                    {row.wonPct.toFixed(1)}%
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function MatchPointsTable({
    rows,
    isEstonian,
    text,
    pointsKey,
}: {
    rows: TriviaMatchTotalRow[];
    isEstonian: boolean;
    text: TriviaText;
    pointsKey: "estoniaPoints" | "opponentPoints" | "totalPoints";
}) {
    const source = useDataSource();
    const pointsHeader =
        pointsKey === "estoniaPoints"
            ? text.estoniaPoints
            : pointsKey === "opponentPoints"
              ? text.opponentPoints
              : isEstonian
                ? "Kokku"
                : "Total";
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead className="bg-slate-50">
                    <tr className="text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                        <th className="px-3 py-3 text-center">{text.rank}</th>
                        <th className="px-3 py-3">{text.date}</th>
                        <th className="px-3 py-3">{text.opponent}</th>
                        <th className="px-3 py-3 text-center">{text.score}</th>
                        <th className="px-3 py-3 text-center">{text.matchSets}</th>
                        <th className="px-3 py-3 text-center">{pointsHeader}</th>
                        <th className="px-3 py-3">{text.competition}</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => {
                        const opponent = isEstonian ? row.opponent : (row.opponentEn ?? row.opponent);
                        const competition = isEstonian
                            ? row.competition
                            : (row.competitionEn ?? row.competition);
                        const scoreTarget = row.hasAdditionalSets
                            ? matchPath(source, row.matchId, true)
                            : matchPath(source, row.matchId);
                        const scoreStyle = getScoreStyle(row.estoniaSets, row.opponentSets);

                        return (
                            <tr
                                key={`${row.matchId}-${index}`}
                                className="border-b border-slate-100 last:border-b-0"
                            >
                                <td className="px-2 py-2 font-semibold text-slate-500">{index + 1}</td>
                                <td className="px-2 py-2">{formatDateDMY(row.matchDate)}</td>
                                <td className="px-2 py-2 font-medium text-slate-800">{opponent}</td>
                                <td className="px-2 py-2 text-center font-semibold">
                                    <a href={scoreTarget} className={`${scoreStyle} hover:underline`}>
                                        {row.estoniaSets}-{row.opponentSets}
                                    </a>
                                </td>
                                <td className="px-2 py-2 text-center text-slate-700">
                                    {row.setScores.map((set) => `${set.estoniaPoints}-${set.opponentPoints}`).join(", ")}
                                </td>
                                <td className="px-2 py-2 text-center font-semibold text-estonia-dark">
                                    {row[pointsKey]}
                                </td>
                                <td className="px-2 py-2 text-slate-600">{competition ?? "-"}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function SetsTable({
    rows,
    isEstonian,
    text,
    showDuration = false,
}: {
    rows: TriviaSetRow[];
    isEstonian: boolean;
    text: TriviaText;
    showDuration?: boolean;
}) {
    const source = useDataSource();
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
                <thead className="bg-slate-50">
                    <tr className="text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                        <th className="px-3 py-3 text-center">{text.rank}</th>
                        <th className="px-3 py-3">{text.date}</th>
                        <th className="px-3 py-3">{text.opponent}</th>
                        <th className="px-3 py-3 text-center">{text.score}</th>
                        <th className="px-3 py-3 text-center">{text.setScore}</th>
                        {showDuration && <th className="px-3 py-3 text-center">{text.durationMinutes}</th>}
                        <th className="px-3 py-3">{text.competition}</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => {
                        const opponent = isEstonian ? row.opponent : (row.opponentEn ?? row.opponent);
                        const competition = isEstonian
                            ? row.competition
                            : (row.competitionEn ?? row.competition);
                        const scoreStyle = getScoreStyle(row.estoniaSets, row.opponentSets);
                        const setResultStyle = getScoreStyle(row.estoniaPoints, row.opponentPoints);
                        const scoreTarget = row.hasAdditionalSets
                            ? matchPath(source, row.matchId, true)
                            : matchPath(source, row.matchId);

                        return (
                            <tr
                                key={`${row.matchId}-${row.setNumber}-${index}`}
                                className="border-b border-slate-100 last:border-b-0"
                            >
                                <td className="px-2 py-2 text-center font-semibold text-slate-500">{index + 1}</td>
                                <td className="px-2 py-2">{formatDateDMY(row.matchDate)}</td>
                                <td className="px-2 py-2 font-medium text-slate-800">{opponent}</td>
                                <td className="px-2 py-2 text-center font-semibold">
                                    <a href={scoreTarget} className={`${scoreStyle} hover:underline`}>
                                        {row.estoniaSets}-{row.opponentSets}
                                    </a>
                                </td>
                                <td className="px-2 py-2 text-center font-semibold">
                                    <a href={scoreTarget} className={`${setResultStyle} hover:underline`}>
                                        {row.estoniaPoints}-{row.opponentPoints}
                                    </a>
                                </td>
                                {showDuration && (
                                    <td className="px-2 py-2 text-center font-semibold text-estonia-dark">
                                        {typeof row.setDuration === "number" ? row.setDuration : "-"}
                                    </td>
                                )}
                                <td className="px-2 py-2 text-slate-600">{competition ?? "-"}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function HeightTable({ rows, text }: { rows: TriviaPlayerHeightRow[]; text: TriviaText }) {
    const [selectedPosition, setSelectedPosition] = useState<string>("ALL");
    const positions = ["ALL", "SET", "MB", "OH", "OPP", "LIB"];
    const visibleRows = rows
        .filter((row) => selectedPosition === "ALL" || row.position === selectedPosition)
        .slice(0, 10);

    return (
        <div>
            <div className="mb-4 flex flex-wrap justify-center gap-2">
                {positions.map((position) => (
                    <button
                        key={position}
                        type="button"
                        onClick={() => setSelectedPosition(position)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] transition ${selectedPosition === position
                            ? "border-estonia-blue bg-estonia-blue text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            }`}
                    >
                        {position === "ALL" ? text.allPositions : position}
                    </button>
                ))}
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[320px] border-collapse text-sm">
                    <thead className="bg-slate-50">
                        <tr className="text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                            <th className="px-3 py-3 text-center">{text.rank}</th>
                            <th className="px-3 py-3">{text.playerName}</th>
                            <th className="px-3 py-3 text-center">{text.height}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {visibleRows.map((row, index) => (
                            <tr key={row.playerId} className="border-b border-slate-100 last:border-b-0">
                                <td className="px-2 py-2 font-semibold text-slate-500">{index + 1}</td>
                                <td className="px-2 py-2 font-medium text-slate-800"><PlayerName name={row.name} /></td>
                                <td className="px-2 py-2 text-center font-semibold text-estonia-dark">
                                    {row.heightCm} cm
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function ShirtNumberTable({ rows, text }: { rows: TriviaShirtNumberRow[]; text: TriviaText }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-sm">
                <thead className="bg-slate-50">
                    <tr className="text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                        <th className="px-3 py-3 text-center">{text.shirtNumber}</th>
                        <th className="px-3 py-3">{text.players}</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.shirtNumber} className="border-b border-slate-100 last:border-b-0">
                            <td className="px-2 py-2 text-center font-semibold text-estonia-dark">
                                {row.shirtNumber}
                            </td>
                            <td className="px-2 py-2 text-slate-800">{row.players.join(", ")}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function formatAge(row: TriviaPlayerAgeRow, isEstonian: boolean) {
    return isEstonian
        ? `${row.ageYears} a ${row.ageRemainderDays} p`
        : `${row.ageYears} y ${row.ageRemainderDays} d`;
}

function AgeTable({
    rows,
    isEstonian,
    text,
}: {
    rows: TriviaPlayerAgeRow[];
    isEstonian: boolean;
    text: TriviaText;
}) {
    const source = useDataSource();
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead className="bg-slate-50">
                    <tr className="text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                        <th className="px-3 py-3 text-center">{text.rank}</th>
                        <th className="px-3 py-3">{text.playerName}</th>
                        <th className="px-3 py-3">{text.date}</th>
                        <th className="px-3 py-3">{text.opponent}</th>
                        <th className="px-3 py-3 text-center">{text.score}</th>
                        <th className="px-3 py-3 text-center">{text.age}</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.slice(0, 10).map((row, index) => {
                        const opponent = isEstonian ? row.opponent : (row.opponentEn ?? row.opponent);
                        const scoreTarget = row.hasAdditionalSets ? matchPath(source, row.matchId, true) : matchPath(source, row.matchId);
                        const scoreStyle = getScoreStyle(row.estoniaSets, row.opponentSets);

                        return (
                            <tr key={`${row.playerId}-${row.matchId}`} className="border-b border-slate-100 last:border-b-0">
                                <td className="px-2 py-2 text-center font-semibold text-slate-500">{index + 1}</td>
                                <td className="px-2 py-2 font-medium text-slate-800"><PlayerName name={row.name} /></td>
                                <td className="px-2 py-2">{formatDateDMY(row.date)}</td>
                                <td className="px-2 py-2 text-slate-800">{opponent}</td>
                                <td className="px-2 py-2 text-center font-semibold">
                                    <a href={scoreTarget} className={`${scoreStyle} hover:underline`}>
                                        {row.estoniaSets}-{row.opponentSets}
                                    </a>
                                </td>
                                <td className="px-2 py-2 text-center font-semibold text-estonia-dark">
                                    {formatAge(row, isEstonian)}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

function formatDurationMinutes(minutes: number | null): string {
    const total = Math.round(minutes ?? 0);
    const hours = Math.floor(total / 60);
    const remainder = total % 60;
    return hours > 0 ? `${hours} h ${remainder} min` : `${remainder} min`;
}

function MatchDurationTable({
    rows,
    isEstonian,
    text,
}: {
    rows: TriviaMatchDurationRow[];
    isEstonian: boolean;
    text: TriviaText;
}) {
    const source = useDataSource();
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-sm">
                <thead className="bg-slate-50">
                    <tr className="text-left text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                        <th className="px-3 py-3 text-center">{text.rank}</th>
                        <th className="px-3 py-3">{text.date}</th>
                        <th className="px-3 py-3">{text.opponent}</th>
                        <th className="px-3 py-3 text-center">{text.score}</th>
                        <th className="px-3 py-3 text-center">{text.durationMinutes}</th>
                        <th className="px-3 py-3">{text.competition}</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => {
                        const opponent = isEstonian ? row.opponent : (row.opponentEn ?? row.opponent);
                        const competition = isEstonian
                            ? row.competition
                            : (row.competitionEn ?? row.competition);
                        const scoreTarget = row.hasAdditionalSets
                            ? matchPath(source, row.matchId, true)
                            : matchPath(source, row.matchId);
                        const scoreStyle = getScoreStyle(row.estoniaSets, row.opponentSets);

                        return (
                            <tr
                                key={`${row.matchId}-${index}`}
                                className="border-b border-slate-100 last:border-b-0"
                            >
                                <td className="px-2 py-2 text-center font-semibold text-slate-500">{index + 1}</td>
                                <td className="px-2 py-2">{formatDateDMY(row.matchDate)}</td>
                                <td className="px-2 py-2 font-medium text-slate-800">{opponent}</td>
                                <td className="px-2 py-2 text-center font-semibold">
                                    <a href={scoreTarget} className={`${scoreStyle} hover:underline`}>
                                        {row.estoniaSets}-{row.opponentSets}
                                    </a>
                                </td>
                                <td className="px-2 py-2 text-center font-semibold text-estonia-dark">
                                    {formatDurationMinutes(row.durationMinutes)}
                                </td>
                                <td className="px-2 py-2 text-slate-600">{competition ?? "-"}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

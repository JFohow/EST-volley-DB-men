import { useSuspenseQuery, useQueryErrorResetBoundary } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { allMatchesOptions, type MatchesSource, type MatchListItem } from "@/lib/matches.queries";
import { bySetNumber, formatSetScore } from "@/lib/set-scores";
import { getUnavailableStatSet } from "@/lib/match-unavailable-stats";
import { useTranslation } from "react-i18next";
import { ExternalLink, FileText } from "lucide-react";
import MultiSelect from "@/components/ui/multi-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createFileRoute, useRouter, Outlet } from "@tanstack/react-router";
import { matchPath } from "@/lib/data-source";

export const Route = createFileRoute("/matches")({
  head: () => ({
    meta: [
      { title: "Matches — Eesti Võrkpall DB" },
      {
        name: "description",
        content:
          "Complete archive of Estonia Men's National Volleyball Team matches: dates, opponents, competitions, and set scores.",
      },
      { property: "og:title", content: "Matches — Eesti Võrkpall DB" },
      {
        property: "og:description",
        content: "Every match played by the Estonia Men's National Volleyball Team.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(allMatchesOptions()),
  component: MatchesPage,
  errorComponent: MatchesError,
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="font-display text-3xl uppercase italic">No matches</h1>
    </div>
  ),
});

function getLocalizedOpponent(match: MatchListItem, currentLanguage: "et" | "en") {
  return currentLanguage === "et" ? match.opponent : (match.opponent_en ?? match.opponent);
}

function getLocalizedCompetition(match: MatchListItem, currentLanguage: "et" | "en") {
  return currentLanguage === "et" ? match.competition : (match.competition_en ?? match.competition);
}

export function MatchesError({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  const { reset: qReset } = useQueryErrorResetBoundary();
  return (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <h1 className="font-display text-3xl uppercase italic">Data unavailable</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {error.message || "Could not reach the database."}
      </p>
      <button
        onClick={() => {
          qReset();
          router.invalidate();
          reset();
        }}
        className="mt-6 rounded-md bg-estonia-dark px-4 py-2 text-sm font-medium text-white hover:bg-estonia-blue"
      >
        Try again
      </button>
    </div>
  );
}
export function MatchesPage({ source = "men" }: { source?: MatchesSource }) {
  const { data: matches } = useSuspenseQuery(allMatchesOptions(source));
  const { t, i18n } = useTranslation();
  const [matchType, setMatchType] = useState<"ALL" | "OFFICIAL" | "COMPETITIVE" | "NON_OFFICIAL">(
    "OFFICIAL",
  );
  const [statisticsCoverageFilter, setStatisticsCoverageFilter] = useState<
    "all" | "full" | "partial" | "none"
  >("all");
  const [selectedYear, setSelectedYear] = useState<string[]>(["all"]);
  const [selectedCompetition, setSelectedCompetition] = useState<string[]>(["all"]);
  const [selectedOpponent, setSelectedOpponent] = useState<string[]>(["all"]);
  const currentLanguage = i18n.language?.startsWith("et") ? "et" : "en";

  const matchTypeFilteredRows = useMemo(() => {
    return matches.filter((m) => {
      const matchesType =
        matchType === "OFFICIAL"
          ? m.am === true
          : matchType === "COMPETITIVE"
            ? m.vm === true
            : matchType === "NON_OFFICIAL"
              ? m.mam === true
              : true;
      const matchesCoverage =
        statisticsCoverageFilter === "all" || m.statisticsCoverage === statisticsCoverageFilter;

      return matchesType && matchesCoverage;
    });
  }, [matches, matchType, statisticsCoverageFilter]);

  const yearOptions = useMemo(() => {
    const values = new Set<string>();

    matchTypeFilteredRows.forEach((m) => {
      const localizedCompetition = getLocalizedCompetition(m, currentLanguage);
      const localizedOpponent = getLocalizedOpponent(m, currentLanguage);

      if (
        !selectedCompetition.includes("all") &&
        localizedCompetition &&
        !selectedCompetition.includes(localizedCompetition)
      )
        return;
      if (
        !selectedOpponent.includes("all") &&
        localizedOpponent &&
        !selectedOpponent.includes(localizedOpponent)
      )
        return;

      values.add(new Date(m.match_date).getFullYear().toString());
    });

    return [...values].sort().reverse();
  }, [matchTypeFilteredRows, selectedCompetition, selectedOpponent, currentLanguage]);

  const competitionOptions = useMemo(() => {
    const values = new Set<string>();

    matchTypeFilteredRows.forEach((m) => {
      const localizedCompetition = getLocalizedCompetition(m, currentLanguage);
      const localizedOpponent = getLocalizedOpponent(m, currentLanguage);

      if (!selectedYear.includes("all")) {
        const year = new Date(m.match_date).getFullYear().toString();
        if (!selectedYear.includes(year)) return;
      }
      if (
        !selectedOpponent.includes("all") &&
        localizedOpponent &&
        !selectedOpponent.includes(localizedOpponent)
      )
        return;

      if (localizedCompetition) values.add(localizedCompetition);
    });

    return [...values].sort();
  }, [matchTypeFilteredRows, selectedYear, selectedOpponent, currentLanguage]);

  const opponentOptions = useMemo(() => {
    const values = new Set<string>();

    matchTypeFilteredRows.forEach((m) => {
      const localizedCompetition = getLocalizedCompetition(m, currentLanguage);
      const localizedOpponent = getLocalizedOpponent(m, currentLanguage);

      if (!selectedYear.includes("all")) {
        const year = new Date(m.match_date).getFullYear().toString();
        if (!selectedYear.includes(year)) return;
      }
      if (
        !selectedCompetition.includes("all") &&
        localizedCompetition &&
        !selectedCompetition.includes(localizedCompetition)
      )
        return;

      if (localizedOpponent) values.add(localizedOpponent);
    });

    return [...values].sort();
  }, [matchTypeFilteredRows, selectedYear, selectedCompetition, currentLanguage]);

  useEffect(() => {
    const allowed = new Set(yearOptions);
    setSelectedYear((current) => {
      if (current.includes("all")) return current;
      const next = current.filter((v) => allowed.has(v));
      return next.length > 0 ? next : ["all"];
    });
  }, [yearOptions]);

  useEffect(() => {
    const allowed = new Set(competitionOptions);
    setSelectedCompetition((current) => {
      if (current.includes("all")) return current;
      const next = current.filter((v) => allowed.has(v));
      return next.length > 0 ? next : ["all"];
    });
  }, [competitionOptions]);

  useEffect(() => {
    const allowed = new Set(opponentOptions);
    setSelectedOpponent((current) => {
      if (current.includes("all")) return current;
      const next = current.filter((v) => allowed.has(v));
      return next.length > 0 ? next : ["all"];
    });
  }, [opponentOptions]);

  const filtered = useMemo(() => {
    return matchTypeFilteredRows.filter((m) => {
      const opponent = getLocalizedOpponent(m, currentLanguage);
      const competition = getLocalizedCompetition(m, currentLanguage);

      if (!selectedYear.includes("all") && selectedYear.length > 0) {
        const year = new Date(m.match_date).getFullYear().toString();
        if (!selectedYear.includes(year)) return false;
      }

      if (!selectedCompetition.includes("all") && selectedCompetition.length > 0) {
        if (!competition || !selectedCompetition.includes(competition)) return false;
      }

      if (!selectedOpponent.includes("all") && selectedOpponent.length > 0) {
        if (!opponent || !selectedOpponent.includes(opponent)) return false;
      }

      return true;
    });
  }, [matchTypeFilteredRows, selectedYear, selectedCompetition, selectedOpponent, currentLanguage]);

  const selectedOpponentRecord = useMemo(() => {
    if (selectedOpponent.includes("all") || selectedOpponent.length === 0) {
      return null;
    }

    const rows = matchTypeFilteredRows.filter((m) => {
      const opponent = getLocalizedOpponent(m, currentLanguage);
      const competition = getLocalizedCompetition(m, currentLanguage);

      if (!selectedYear.includes("all") && selectedYear.length > 0) {
        const year = new Date(m.match_date).getFullYear().toString();
        if (!selectedYear.includes(year)) return false;
      }

      if (!selectedCompetition.includes("all") && selectedCompetition.length > 0) {
        if (!competition || !selectedCompetition.includes(competition)) return false;
      }

      return selectedOpponent.includes(opponent);
    });

    const wins = rows.filter((m) => m.estonia_sets > m.opponent_sets).length;
    const draws = rows.filter((m) => m.estonia_sets === m.opponent_sets).length;
    const losses = rows.filter((m) => m.estonia_sets < m.opponent_sets).length;

    return {
      count: rows.length,
      wins,
      draws,
      losses,
      label:
        selectedOpponent.length === 1
          ? selectedOpponent[0]
          : t("matches.selectedOpponents", { count: selectedOpponent.length }),
    };
  }, [
    matchTypeFilteredRows,
    selectedYear,
    selectedCompetition,
    selectedOpponent,
    currentLanguage,
    t,
  ]);

  const vmMatches = matches.filter((m) => m.vm);
  const vmWins = vmMatches.filter((m) => m.estonia_sets > m.opponent_sets).length;

  const amMatches = matches.filter((m) => m.am);
  const amWins = amMatches.filter((m) => m.estonia_sets > m.opponent_sets).length;

  const mamMatches = matches.filter((m) => m.mam);
  const mamWins = mamMatches.filter((m) => m.estonia_sets > m.opponent_sets).length;

  const allMatches = matches.filter((m) => m.am || m.mam);
  const allWins = allMatches.filter((m) => m.estonia_sets > m.opponent_sets).length;

  return (
    <>
      <div className="text-slate-900">
        <main className="mx-auto w-full max-w-[1400px] px-6 pb-10 pt-6">
          <section className="mb-6">
            <Segmented
              value={matchType}
              onChange={(v) => setMatchType(v as typeof matchType)}
              options={[
                {
                  value: "OFFICIAL",
                  label: t("matches.officialMatches"),
                  total: amMatches.length,
                  winPct: winPercent(amWins, amMatches.length),
                },
                {
                  value: "COMPETITIVE",
                  label: t("matches.competitiveMatches"),
                  total: vmMatches.length,
                  winPct: winPercent(vmWins, vmMatches.length),
                },
                {
                  value: "NON_OFFICIAL",
                  label: t("matches.nonOfficialMatches"),
                  total: mamMatches.length,
                  winPct: winPercent(mamWins, mamMatches.length),
                },
                {
                  value: "ALL",
                  label: t("matches.allMatches"),
                  total: allMatches.length,
                  winPct: winPercent(allWins, allMatches.length),
                },
              ]}
            />

            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(4,minmax(0,1fr))]">
              <MultiSelect
                options={yearOptions.map((y) => ({ value: y, label: y }))}
                value={selectedYear}
                onChange={(v) =>
                  setSelectedYear(v.length === 0 ? ["all"] : v.includes("all") ? ["all"] : v)
                }
                placeholder={t("matches.filters.allYears")}
                className="w-full"
                align="center"
              />

              <MultiSelect
                options={competitionOptions.map((c) => ({ value: c, label: c }))}
                value={selectedCompetition}
                onChange={(v) =>
                  setSelectedCompetition(v.length === 0 ? ["all"] : v.includes("all") ? ["all"] : v)
                }
                placeholder={t("matches.filters.allCompetitions")}
                className="w-full"
                align="center"
              />

              <MultiSelect
                options={opponentOptions.map((o) => ({ value: o, label: o }))}
                value={selectedOpponent}
                onChange={(v) =>
                  setSelectedOpponent(v.length === 0 ? ["all"] : v.includes("all") ? ["all"] : v)
                }
                placeholder={t("matches.filters.allOpponents")}
                className="w-full"
                align="center"
              />

              <Select
                value={statisticsCoverageFilter}
                onValueChange={(value) =>
                  setStatisticsCoverageFilter(value as typeof statisticsCoverageFilter)
                }
              >
                <SelectTrigger
                  className="relative h-10 w-full min-w-0 justify-center rounded-md border-white/20 bg-white/10 px-4 text-center text-sm text-white backdrop-blur-sm transition hover:border-white/30 hover:bg-white/20 [&>svg]:hidden"
                  aria-label={t("matches.filters.statisticsCoverage")}
                >
                  <span
                    className={`flex-1 truncate text-center ${statisticsCoverageFilter === "all" ? "text-white/70" : "text-white"}`}
                  >
                    <SelectValue placeholder={t("matches.filters.allStatistics")} />
                  </span>
                  <span className="absolute right-3 text-xs text-white/60">▾</span>
                </SelectTrigger>
                <SelectContent className="border-white/20 bg-[#071A3B] text-white">
                  <SelectItem className="focus:bg-white/10 focus:text-white" value="all">
                    {t("matches.filters.allStatistics")}
                  </SelectItem>
                  <SelectItem className="focus:bg-white/10 focus:text-white" value="full">
                    {t("matches.filters.fullStatistics")}
                  </SelectItem>
                  <SelectItem className="focus:bg-white/10 focus:text-white" value="partial">
                    {t("matches.filters.partialStatistics")}
                  </SelectItem>
                  <SelectItem className="focus:bg-white/10 focus:text-white" value="none">
                    {t("matches.filters.withoutStatistics")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </section>

          <div className="mb-6 flex items-stretch gap-4">
            <div className="flex shrink-0 items-center border-r-2 border-estonia-blue pr-4 text-2xl font-bold leading-tight tracking-widest text-white">
              {t("matches.importantLabel")}
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-white/55">
              {t("common.databaseExplanationBefore")}{" "}
              <a
                href="https://volley.ee/evf/koondiste-biograafia"
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-dotted underline-offset-4 hover:text-white"
              >
                {t("common.databaseExplanationLink")}
                <ExternalLink className="ml-1 inline-block h-3 w-3 align-baseline" />
              </a>
              {t("common.databaseExplanationAfter")} {t("matches.additionalSetsInfo")}
            </p>
          </div>

          {selectedOpponentRecord ? (
            <div className="mb-6 rounded-xl border border-white/15 bg-white/5 p-4">
              <div className="mb-3 text-center text-sm font-bold uppercase tracking-[0.18em] text-white/60">
                {t("matches.opponentRecordTitle", { opponent: selectedOpponentRecord.label })}
              </div>
              <div className="grid gap-4 sm:grid-cols-4">
                <RecordKpi label={t("common.total")} value={selectedOpponentRecord.count} />
                <RecordKpi label={t("common.wins")} value={selectedOpponentRecord.wins} />
                <RecordKpi label={t("common.draws")} value={selectedOpponentRecord.draws} />
                <RecordKpi label={t("common.losses")} value={selectedOpponentRecord.losses} />
              </div>
            </div>
          ) : null}

          <div className="overflow-hidden rounded-xl border border-white/15 bg-white/5 shadow-sm backdrop-blur-sm">
            <div className="hidden grid-cols-13 gap-3 border-b border-white/15 bg-white/10 px-6 py-4 text-[11px] font-bold uppercase tracking-[0.2em] text-white/70 md:grid">
              <div className="col-span-2 text-center">{t("matches.date")}</div>

              <div className="col-span-3 text-center">{t("matches.opponent")}</div>

              <div className="col-span-3 text-center">{t("matches.score")}</div>

              <div className="col-span-2 text-center">{t("matches.competition")}</div>

              <div className="col-span-2 text-center">{t("matches.city")}</div>

              <div className="col-span-1 text-center">{t("matches.statistics")}</div>
            </div>
            {filtered.length === 0 ? (
              <div className="p-12 text-center">
                <p className="font-display text-xl uppercase italic text-white/40">
                  {t("common.noResults")}
                </p>
                <p className="mt-2 text-sm text-white/60">Adjust filters or clear the search.</p>
              </div>
            ) : (
              <ul className="divide-y divide-white/10">
                {filtered.map((m) => (
                  <MatchRow key={m.match_id} match={m} matchType={matchType} source={source} />
                ))}
              </ul>
            )}
          </div>
        </main>
      </div>

      <Outlet />
    </>
  );
}

function RecordKpi({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-center">
      <div className="font-display text-2xl text-white">{value.toLocaleString("en-US")}</div>
      <div className="mt-1 text-[10px] uppercase tracking-widest text-white/60">{label}</div>
    </div>
  );
}

function Kpi({
  label,
  value,
  divider = true,
  dividerColor = "border-estonia-blue",
}: {
  label: string;
  value: number | string;
  divider?: boolean;
  dividerColor?: string;
}) {
  return (
    <div className={`${divider ? `border-l-2 ${dividerColor} pl-4` : ""} text-center`}>
      <div className="font-display text-3xl">
        {typeof value === "number" ? value.toLocaleString("en-US") : value}
      </div>
      <div className="mt-1 text-[10px] uppercase tracking-widest opacity-60">{label}</div>
    </div>
  );
}

function winPercent(wins: number, total: number) {
  return total > 0 ? Math.round((wins / total) * 100) : 0;
}

function Segmented({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: {
    value: string;
    label: string;
    total: number;
    winPct: number;
  }[];
}) {
  const { t } = useTranslation();
  return (
    <div className="w-full overflow-hidden rounded-md border border-white/20 bg-white/10 text-xs font-semibold uppercase tracking-[0.12em]">
      <div className="grid grid-cols-2 sm:grid-cols-4">
        {options.map((o, index) => {
          const active = o.value === value;
          return (
            <button
              key={o.value}
              onClick={() => onChange(o.value)}
              className={`min-w-0 px-2 py-1.5 text-center text-xs uppercase leading-tight transition-colors sm:px-3 sm:py-1.5 sm:text-base ${index % 2 === 0 ? "border-r border-white/20" : ""} ${index < 2 ? "border-b border-white/20 sm:border-b-0" : ""} ${index < 3 ? "sm:border-r sm:border-white/20" : ""} ${active ? "bg-estonia-blue text-white" : "text-white/70 hover:bg-white/10"}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 border-t border-white/20 bg-white/5 text-white sm:grid-cols-4">
        {options.map((o, index) => (
          <button
            key={`${o.value}-stats`}
            type="button"
            onClick={() => onChange(o.value)}
            className={`grid cursor-pointer grid-cols-2 gap-2 px-3 py-2 text-center transition-colors ${o.value === value ? "bg-estonia-blue" : "hover:bg-white/10"} ${index % 2 === 0 ? "border-r border-white/20" : ""} ${index < 2 ? "border-b border-white/20 sm:border-b-0" : ""} ${index < 3 ? "sm:border-r sm:border-white/20" : ""}`}
          >
            <Kpi label={t("matches.gamesCount")} value={o.total} divider={false} />
            <Kpi
              label={t("common.winPct")}
              value={`${o.winPct}%`}
              dividerColor={o.value === value ? "border-white" : "border-estonia-blue"}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

function MatchRow({
  match,
  matchType,
  source,
}: {
  match: MatchListItem;
  matchType: "ALL" | "OFFICIAL" | "COMPETITIVE" | "NON_OFFICIAL";
  source: MatchesSource;
}) {
  const { t, i18n } = useTranslation();
  const currentLanguage = i18n.language?.startsWith("et") ? "et" : "en";
  const resultStyle =
    match.estonia_sets > match.opponent_sets
      ? "text-sky-300"
      : match.estonia_sets === match.opponent_sets
        ? "text-emerald-300"
        : "text-red-300";
  const opponent =
    currentLanguage === "et" ? match.opponent : (match.opponent_en ?? match.opponent);
  const competition =
    currentLanguage === "et" ? match.competition : (match.competition_en ?? match.competition);
  const city = currentLanguage === "et" ? match.city : (match.city_en ?? match.city);
  const officialSetsPlayed = match.estonia_sets + match.opponent_sets;
  const setsInOrder = [...(match.match_sets ?? [])].sort(bySetNumber);
  const officialSetScores = setsInOrder
    .filter((set) => set.set_number <= 5)
    .map(formatSetScore)
    .join(" • ");
  const additionalSetScores = setsInOrder
    .filter((set) => set.set_number > 5)
    .map(formatSetScore)
    .join(" • ");
  const hasAdditionalSets = match.has_additional_sets && additionalSetScores !== "";
  const scoreTarget = matchPath(source, match.match_id, matchType === "ALL" && !!hasAdditionalSets);
  const statsTarget = matchPath(source, match.match_id);
  const detailLine = currentLanguage === "et" ? match.notes : (match.notes_en ?? match.notes);
  const statsIconClass =
    getUnavailableStatSet(match.match_unavailable_stats).size > 0 ||
    match.statsCoverage === "partial"
      ? "text-amber-300 hover:text-amber-200"
      : match.statsCoverage === "full"
        ? "text-emerald-300 hover:text-emerald-200"
        : match.statsCoverage === "playersOnly"
          ? "text-red-300 hover:text-red-200"
          : "text-white/40 hover:text-white/60 opacity-70";
  const statsTitle =
    match.statsCoverage === "full"
      ? t("matches.stats_full")
      : match.statsCoverage === "partial"
        ? t("matches.stats_partial")
        : match.statsCoverage === "playersOnly"
          ? t("matches.stats_players_only")
          : t("matches.stats_none");

  return (
    <li
      className={`flex flex-col gap-2 px-4 py-2 transition-colors hover:bg-white/10 md:grid md:grid-cols-13 md:items-center md:gap-3 md:px-6 ${
        match.am ? "bg-transparent" : "bg-white/[0.03]"
      }`}
    >
      <div className="col-span-2 text-center text-white/70">
        {new Date(match.match_date).toLocaleDateString("et-EE", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        })}
      </div>

      <div className="col-span-3 flex items-center justify-center gap-2 text-center">
        <span className="font-display text-xl uppercase tracking-[0.08em] text-white">
          {opponent || "—"}
        </span>
      </div>

      <div className="col-span-3 flex items-center justify-center">
        <div className={`min-w-[110px] rounded-lg px-3 py-1 text-center ${resultStyle}`}>
          <a
            href={scoreTarget}
            className="font-display text-2xl leading-none underline-offset-2 hover:underline"
          >
            {match.estonia_sets}–{match.opponent_sets}
          </a>

          {officialSetScores || (matchType === "ALL" && hasAdditionalSets) ? (
            <div className="mt-1 text-xs font-medium text-white/80">
              {officialSetScores}
              {matchType === "ALL" && hasAdditionalSets && (
                <span
                  className={`text-amber-300 ${officialSetScores ? "ml-2 border-l-2 border-amber-300 pl-2" : ""}`}
                >
                  {additionalSetScores}
                </span>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <div className="col-span-2 text-center text-sm font-medium text-white/85">
        {competition ?? "—"}
      </div>

      <div className="col-span-2 text-center text-sm text-white/60">{city ?? "—"}</div>

      <div className="col-span-1 flex justify-center gap-1">
        <a href={statsTarget} title={statsTitle} className={`transition-colors ${statsIconClass}`}>
          <FileText className="h-5 w-5" />
        </a>

        {/* additional sets link removed: match page now supports toggling official/all stats */}
      </div>

      {detailLine ? (
        <div className="col-span-13 text-center text-xs font-semibold text-amber-300">
          {detailLine}
        </div>
      ) : null}
    </li>
  );
}

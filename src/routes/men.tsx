import { createFileRoute, useRouter } from "@tanstack/react-router";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";
import { useQueryClient, useSuspenseQuery, useQueryErrorResetBoundary } from "@tanstack/react-query";
import { homeSummaryOptions, recentMatchesOptions, type MatchFilter, type RecentMatch } from "@/lib/home.queries";
import { gameHighsOptions, type GameHighRow } from "@/lib/game-highs.queries";
import { totalTopOptions, type TotalTopRow } from "@/lib/total-top.queries";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { matchPath, type DataSource } from "@/lib/data-source";
import { formatSetScore } from "@/lib/set-scores";
import { getCountryFlag } from "@/lib/country-flags";
import {
  homeCardConfigOptions,
  type HomeCardMetricConfig,
} from "@/lib/home-card-config";

const ADMIN_EMAILS = new Set(["karl_juhkami@hotmail.com", "mjuhkami@gmail.com"]);

type CoverageMatchType = "official" | "competitive" | "nonCompetitive" | "all";
type HomeSource = DataSource;

const RECENT_FILTER_BY_COVERAGE: Record<CoverageMatchType, MatchFilter> = {
  official: "official",
  competitive: "competition",
  nonCompetitive: "unofficial",
  all: "all",
};

export const Route = createFileRoute("/men")({
  head: () => ({
    meta: [
      { title: "Estonian Men's National Volleyball Team Database" },
      {
        name: "description",
        content:
          "Every match. Every set. Every appearance. The searchable historical archive of the Estonia Men's National Volleyball Team.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(homeSummaryOptions()),
      context.queryClient.ensureQueryData(totalTopOptions()),
      context.queryClient.ensureQueryData(gameHighsOptions()),
      context.queryClient.ensureQueryData(homeCardConfigOptions()),
    ]),
  component: HomePage,
  errorComponent: HomeError,
});

type TotalTopStatKey =
  | "appearances"
  | "sets"
  | "points"
  | "blockPoints"
  | "plusMinus"
  | "serveTotal"
  | "serveAces"
  | "serveErrors"
  | "receptionTotal"
  | "receptionErrors"
  | "receptionPositivePct"
  | "receptionExcellentPct"
  | "attackTotal"
  | "attackErrors"
  | "attackBlocked"
  | "attackKills"
  | "attackKillPct"
  | "attackEfficiency"
  | "breakPoints";

type TopLeaderCard = {
  stat: TotalTopStatKey;
  statLabel: string;
  configId: string;
  row: TotalTopRow;
  value: number;
};

type GameHighStatKey =
  | "pointsPerGame"
  | "plusMinusBest"
  | "plusMinusWorst"
  | "serveTotal"
  | "serveAces"
  | "serveErrorsMost"
  | "serveErrorsLeast"
  | "receptionTotal"
  | "receptionErrors"
  | "receptionPositivePctBest"
  | "receptionPositivePctWorst"
  | "receptionExcellentPctBest"
  | "receptionExcellentPctWorst"
  | "attackTotal"
  | "attackErrors"
  | "attackBlocked"
  | "attackKills"
  | "attackKillPctBest"
  | "attackKillPctWorst"
  | "attackEfficiencyBest"
  | "attackEfficiencyWorst"
  | "blockPoints";

type RotatingLeaderCard =
  | {
    kind: "totalTop";
    title: string;
    configId: string;
    row: TotalTopRow;
    value: number;
    isPercent: boolean;
  }
  | {
    kind: "gameHigh";
    title: string;
    configId: string;
    row: GameHighRow;
    value: number;
    isPercent: boolean;
    opponent: string;
    competition: string;
    matchDate: string;
    matchHref: string;
  };

type GameHighRotatingCard = Extract<RotatingLeaderCard, { kind: "gameHigh" }>;

const topStatFields: Array<{ key: TotalTopStatKey; labelKey: string }> = [
  { key: "appearances", labelKey: "totalTop.metrics.mostAppearances" },
  { key: "sets", labelKey: "totalTop.metrics.mostSets" },
  { key: "points", labelKey: "totalTop.metrics.mostPoints" },
  { key: "breakPoints", labelKey: "totalTop.metrics.mostBreakPoints" },
  { key: "plusMinus", labelKey: "totalTop.metrics.bestPlusMinus" },
  { key: "serveTotal", labelKey: "totalTop.metrics.mostServes" },
  { key: "serveAces", labelKey: "totalTop.metrics.mostServeAces" },
  { key: "serveErrors", labelKey: "totalTop.metrics.mostServeErrors" },
  { key: "receptionTotal", labelKey: "totalTop.metrics.mostReceptions" },
  { key: "receptionErrors", labelKey: "totalTop.metrics.mostReceptionErrors" },
  { key: "receptionPositivePct", labelKey: "totalTop.metrics.bestReceptionPct" },
  { key: "receptionExcellentPct", labelKey: "totalTop.metrics.bestIdealReceptionPct" },
  { key: "attackTotal", labelKey: "totalTop.metrics.mostAttacks" },
  { key: "attackErrors", labelKey: "totalTop.metrics.mostAttackErrors" },
  { key: "attackBlocked", labelKey: "totalTop.metrics.mostAttackBlocks" },
  { key: "attackKills", labelKey: "totalTop.metrics.mostSuccessfulAttack" },
  { key: "attackKillPct", labelKey: "totalTop.metrics.bestAttackPct" },
  { key: "attackEfficiency", labelKey: "totalTop.metrics.bestAttackEffPct" },
  { key: "blockPoints", labelKey: "totalTop.metrics.mostBlockPoints" },
];

const gameHighFields: Array<{
  key: GameHighStatKey;
  labelKey: string;
  sortDirection: "asc" | "desc";
  isPercent?: boolean;
  minAttemptsField?: "serveTotal" | "receptionTotal" | "attackTotal";
  minAttempts?: number;
}> = [
    {
      key: "pointsPerGame",
      labelKey: "gameHighs.categoryDescriptions.pointsInMatch",
      sortDirection: "desc",
    },
    {
      key: "plusMinusBest",
      labelKey: "gameHighs.categoryDescriptions.plusMinusBestInMatch",
      sortDirection: "desc",
    },
    {
      key: "plusMinusWorst",
      labelKey: "gameHighs.categoryDescriptions.plusMinusWorstInMatch",
      sortDirection: "asc",
    },
    {
      key: "serveTotal",
      labelKey: "gameHighs.categoryDescriptions.servesInMatch",
      sortDirection: "desc",
    },
    {
      key: "serveAces",
      labelKey: "gameHighs.categoryDescriptions.acesInMatch",
      sortDirection: "desc",
    },
    {
      key: "serveErrorsMost",
      labelKey: "gameHighs.categoryDescriptions.serveMistakesMostInMatch",
      sortDirection: "desc",
    },
    {
      key: "serveErrorsLeast",
      labelKey: "gameHighs.categoryDescriptions.serveMistakesLeastInMatch",
      sortDirection: "asc",
      minAttemptsField: "serveTotal",
      minAttempts: 10,
    },
    {
      key: "receptionTotal",
      labelKey: "gameHighs.categoryDescriptions.receptionsInMatch",
      sortDirection: "desc",
    },
    {
      key: "receptionErrors",
      labelKey: "gameHighs.categoryDescriptions.receptionMistakesInMatch",
      sortDirection: "desc",
    },
    {
      key: "receptionPositivePctBest",
      labelKey: "gameHighs.categoryDescriptions.receptionPctBestInMatch",
      sortDirection: "desc",
      isPercent: true,
      minAttemptsField: "receptionTotal",
      minAttempts: 10,
    },
    {
      key: "receptionPositivePctWorst",
      labelKey: "gameHighs.categoryDescriptions.receptionPctWorstInMatch",
      sortDirection: "asc",
      isPercent: true,
      minAttemptsField: "receptionTotal",
      minAttempts: 10,
    },
    {
      key: "receptionExcellentPctBest",
      labelKey: "gameHighs.categoryDescriptions.receptionIdealPctBestInMatch",
      sortDirection: "desc",
      isPercent: true,
      minAttemptsField: "receptionTotal",
      minAttempts: 10,
    },
    {
      key: "receptionExcellentPctWorst",
      labelKey: "gameHighs.categoryDescriptions.receptionIdealPctWorstInMatch",
      sortDirection: "asc",
      isPercent: true,
      minAttemptsField: "receptionTotal",
      minAttempts: 10,
    },
    {
      key: "attackTotal",
      labelKey: "gameHighs.categoryDescriptions.attacksInMatch",
      sortDirection: "desc",
    },
    {
      key: "attackErrors",
      labelKey: "gameHighs.categoryDescriptions.attackOutInMatch",
      sortDirection: "desc",
    },
    {
      key: "attackBlocked",
      labelKey: "gameHighs.categoryDescriptions.attackBlockedInMatch",
      sortDirection: "desc",
    },
    {
      key: "attackKills",
      labelKey: "gameHighs.categoryDescriptions.attackSuccessfulInMatch",
      sortDirection: "desc",
    },
    {
      key: "attackKillPctBest",
      labelKey: "gameHighs.categoryDescriptions.attackPctBestInMatch",
      sortDirection: "desc",
      isPercent: true,
      minAttemptsField: "attackTotal",
      minAttempts: 10,
    },
    {
      key: "attackKillPctWorst",
      labelKey: "gameHighs.categoryDescriptions.attackPctWorstInMatch",
      sortDirection: "asc",
      isPercent: true,
      minAttemptsField: "attackTotal",
      minAttempts: 10,
    },
    {
      key: "attackEfficiencyBest",
      labelKey: "gameHighs.categoryDescriptions.attackEfficiencyBestInMatch",
      sortDirection: "desc",
      isPercent: true,
      minAttemptsField: "attackTotal",
      minAttempts: 10,
    },
    {
      key: "attackEfficiencyWorst",
      labelKey: "gameHighs.categoryDescriptions.attackEfficiencyWorstInMatch",
      sortDirection: "asc",
      isPercent: true,
      minAttemptsField: "attackTotal",
      minAttempts: 10,
    },
    {
      key: "blockPoints",
      labelKey: "gameHighs.categoryDescriptions.blocksInMatch",
      sortDirection: "desc",
    },
  ];

function getGameHighValue(row: GameHighRow, key: GameHighStatKey): number | null {
  switch (key) {
    case "pointsPerGame":
      return row.points;
    case "plusMinusBest":
    case "plusMinusWorst":
      return row.plusMinus;
    case "serveTotal":
      return row.serveTotal;
    case "serveAces":
      return row.serveAces;
    case "serveErrorsMost":
    case "serveErrorsLeast":
      return row.serveErrors;
    case "receptionTotal":
      return row.receptionTotal;
    case "receptionErrors":
      return row.receptionErrors;
    case "receptionPositivePctBest":
    case "receptionPositivePctWorst":
      return row.receptionPositivePct;
    case "receptionExcellentPctBest":
    case "receptionExcellentPctWorst":
      return row.receptionExcellentPct;
    case "attackTotal":
      return row.attackTotal;
    case "attackErrors":
      return row.attackErrors;
    case "attackBlocked":
      return row.attackBlocked;
    case "attackKills":
      return row.attackKills;
    case "attackKillPctBest":
    case "attackKillPctWorst":
      return row.attackKillPct;
    case "attackEfficiencyBest":
    case "attackEfficiencyWorst":
      return row.attackEfficiency;
    case "blockPoints":
      return row.blockPoints;
  }
}

function formatLeaderValue(value: number, isPercent: boolean) {
  if (isPercent) {
    return `${Math.round(value)}%`;
  }

  return Number.isInteger(value) ? fmt(value) : value.toFixed(1);
}

function stripTrailingPeriod(value: string) {
  return value.replace(/\.$/, "");
}

function pickGameHighLeader(rows: GameHighRow[], field: (typeof gameHighFields)[number]) {
  const filteredRows = rows.filter((row) => {
    if (field.minAttemptsField && field.minAttempts != null) {
      const attempts = row[field.minAttemptsField] ?? 0;
      if (attempts < field.minAttempts) {
        return false;
      }
    }

    return getGameHighValue(row, field.key) != null;
  });

  const sortedRows = [...filteredRows].sort((left, right) => {
    const leftValue = getGameHighValue(left, field.key) ?? 0;
    const rightValue = getGameHighValue(right, field.key) ?? 0;

    if (leftValue !== rightValue) {
      return field.sortDirection === "asc" ? leftValue - rightValue : rightValue - leftValue;
    }

    return new Date(right.matchDate).getTime() - new Date(left.matchDate).getTime();
  });

  return sortedRows[0] ?? null;
}

export function HomeError({ error, reset }: { error: Error; reset: () => void }) {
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
function fmt(n: number) {
  return n.toLocaleString("en-US");
}

function toNumberOrDefault(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function HomePage({ source = "men" }: { source?: HomeSource }) {
  const { t, i18n } = useTranslation();
  const { data } = useSuspenseQuery(homeSummaryOptions(source));
  const { data: totalTopRows } = useSuspenseQuery(totalTopOptions(source));
  const { data: gameHighRows } = useSuspenseQuery(gameHighsOptions(source));
  const { data: homeCardConfigs } = useSuspenseQuery(homeCardConfigOptions(source));
  const queryClient = useQueryClient();
  const [coverageMatchType, setCoverageMatchType] = useState<CoverageMatchType>("official");
  const recentFilter = RECENT_FILTER_BY_COVERAGE[coverageMatchType];
  const { data: recentMatches } = useSuspenseQuery(recentMatchesOptions(recentFilter, source));
  const [isAdmin, setIsAdmin] = useState(false);
  const [savingHomeCardId, setSavingHomeCardId] = useState<string | null>(null);
  const [homeCardConfigStatus, setHomeCardConfigStatus] = useState("");
  const coverageCounts = data.matchCoverage[coverageMatchType];

  const currentLanguage = i18n.language?.startsWith("et") ? "et" : "en";
  const homeCardConfigMap = useMemo(
    () => new Map(homeCardConfigs.map((config) => [config.id, config])),
    [homeCardConfigs],
  );
  const homeCardLabelMap = useMemo(() => {
    const labels = new Map<string, string>();
    topStatFields.forEach((field) => labels.set(`totalTop:${field.key}`, t(field.labelKey)));
    gameHighFields.forEach((field) => labels.set(`gameHigh:${field.key}`, t(field.labelKey)));
    return labels;
  }, [t]);

  const topLeaders = useMemo<TopLeaderCard[]>(() => {
    return topStatFields
      .map((field) => {
        const leader = totalTopRows.reduce<TotalTopRow | null>((best, row) => {
          const rowValue = row.official[field.key];
          if (!best) {
            return row;
          }
          return rowValue > best.official[field.key] ? row : best;
        }, null);

        if (!leader) {
          return null;
        }

        return {
          stat: field.key,
          statLabel: t(field.labelKey),
          configId: `totalTop:${field.key}`,
          row: leader,
          value: leader.official[field.key],
        };
      })
      .filter((leader): leader is TopLeaderCard => leader !== null);
  }, [t, totalTopRows]);

  const gameHighLeaders = useMemo<GameHighRotatingCard[]>(() => {
    const competitiveRows = gameHighRows.filter((row) => row.vm === true);

    return gameHighFields
      .map((field) => {
        const leader = pickGameHighLeader(competitiveRows, field);
        if (!leader) {
          return null;
        }

        const opponent =
          currentLanguage === "et" ? leader.opponent : (leader.opponentEn ?? leader.opponent);
        const competition =
          currentLanguage === "et"
            ? leader.competition
            : (leader.competitionEn ?? leader.competition);

        return {
          kind: "gameHigh" as const,
          title: t(field.labelKey),
          configId: `gameHigh:${field.key}`,
          row: leader,
          value: getGameHighValue(leader, field.key) ?? 0,
          isPercent: field.isPercent === true,
          opponent,
          competition: competition ?? "—",
          matchDate: new Date(leader.matchDate).toLocaleDateString(currentLanguage === "et" ? "et-EE" : "en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          matchHref: matchPath(source, leader.matchId, leader.mam === true),
        };
      })
      .filter((leader): leader is GameHighRotatingCard => leader !== null);
  }, [gameHighRows, currentLanguage, t, source]);

  const allTimeLeaders = useMemo<RotatingLeaderCard[]>(() => {
    return topLeaders
      .map((leader) => ({
        kind: "totalTop" as const,
        title: leader.statLabel,
        configId: leader.configId,
        row: leader.row,
        value: leader.value,
        isPercent:
          leader.stat === "receptionPositivePct" ||
          leader.stat === "receptionExcellentPct" ||
          leader.stat === "attackKillPct" ||
          leader.stat === "attackEfficiency",
      }))
      .filter((leader) => (homeCardConfigMap.get(leader.configId)?.enabled ?? true));
  }, [homeCardConfigMap, topLeaders]);

  const matchLeaders = useMemo<RotatingLeaderCard[]>(
    () => gameHighLeaders.filter((leader) => (homeCardConfigMap.get(leader.configId)?.enabled ?? true)),
    [gameHighLeaders, homeCardConfigMap],
  );

  async function updateHomeCardConfig(config: HomeCardMetricConfig) {
    if (!isAdmin || savingHomeCardId) return;

    const enabled = !config.enabled;
    setSavingHomeCardId(config.id);
    setHomeCardConfigStatus("");

    const { error } = await supabase
      .from("home_card_configs")
      .upsert({ metric_id: config.id, enabled }, { onConflict: "metric_id" });

    if (error) {
      setHomeCardConfigStatus(error.message);
      setSavingHomeCardId(null);
      return;
    }

    queryClient.setQueryData<HomeCardMetricConfig[]>(homeCardConfigOptions(source).queryKey, (current) =>
      (current ?? []).map((item) => item.id === config.id ? { ...item, enabled } : item),
    );
    setSavingHomeCardId(null);
  }

  useEffect(() => {
    if (source !== "men") return;
    let isMounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) return;
      const user = data.session?.user;
      const appRole = user?.app_metadata?.role;
      const appAdmin = user?.app_metadata?.admin;
      const email = user?.email?.toLowerCase() ?? "";
      setIsAdmin(appRole === "admin" || appAdmin === true || ADMIN_EMAILS.has(email));
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      const appRole = user?.app_metadata?.role;
      const appAdmin = user?.app_metadata?.admin;
      const email = user?.email?.toLowerCase() ?? "";
      setIsAdmin(appRole === "admin" || appAdmin === true || ADMIN_EMAILS.has(email));
    });

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [source]);

  const blocks = {
    title: (
      <div className="min-w-0">
        <h1 className="font-display text-4xl uppercase leading-tight sm:text-5xl">
          {t(source === "women" ? "home.womenTitle" : "home.title")}{" "}
          <span className="text-[#2563EB]">{t("home.titleAccent")}</span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">{t("home.heroSubtitle")}</p>
      </div>
    ),
    counter: (
      <section className="w-full rounded-xl border border-white/25 bg-white/5 p-4 shadow-sm backdrop-blur-[2px] sm:p-5 lg:w-[30rem] lg:shrink-0">
        <div className="grid grid-cols-2 gap-2">
          {([
            ["official", t("matches.officialMatches")],
            ["competitive", t("matches.competitiveMatches")],
            ["nonCompetitive", t("matches.nonOfficialMatches")],
            ["all", t("matches.allMatches")],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={coverageMatchType === value}
              onClick={() => setCoverageMatchType(value)}
              className={`min-h-10 rounded-lg border px-2 py-1.5 text-[10px] font-semibold uppercase leading-tight transition-colors ${coverageMatchType === value
                ? "border-white bg-white text-slate-900"
                : "border-white/30 text-white/80 hover:border-white hover:text-white"
                }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-3 flex justify-center border-b border-white/25 pb-3">
          <span className="font-display text-4xl text-white">
            {fmt(coverageCounts.totalMatches)}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {([
            ["fullStatistics", coverageCounts.fullStatistics, "text-emerald-300"],
            ["partialStatistics", coverageCounts.partialStatistics, "text-amber-300"],
            ["withoutStatistics", coverageCounts.withoutStatistics, "text-white/70"],
          ] as const).map(([labelKey, count, color]) => (
            <div key={labelKey} className="flex min-w-0 flex-col items-center text-center">
              <div className={`font-display text-2xl ${color}`}>{fmt(count)}</div>
              <div className="text-[9px] font-medium uppercase leading-tight text-white/65 sm:text-[10px]">
                <span className="block">
                  {labelKey === "withoutStatistics"
                    ? t("home.matchesWithout")
                    : t("home.matchesWith")}
                </span>
                <span className="block">
                  {labelKey === "withoutStatistics"
                    ? t("home.withoutStatistics")
                    : t(`home.${labelKey}`)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    ),
    recent: (
      <section>
        <h2 className="mb-4 font-display text-2xl uppercase text-center text-white">{t("home.recentMatches")}</h2>
        <div className="space-y-4">
          {recentMatches.length === 0 ? (
            <EmptyMatches />
          ) : (
            recentMatches.map((m) => <MatchRow key={m.match_id} match={m} source={source} />)
          )}
        </div>
      </section>
    ),
    rotating: (
      <div className="space-y-4">
        <LeaderPanel title={t("home.allTimeRecords")} leaders={allTimeLeaders} />
        <LeaderPanel title={t("home.matchRecords")} leaders={matchLeaders} />
      </div>
    ),
  };

  return (
    <div className="min-h-screen text-slate-900" style={HOME_HERO_BACKGROUND}>
      <section className="relative overflow-hidden text-white">
        <div className="relative mx-auto flex max-w-7xl flex-col gap-4 px-4 py-3 sm:px-6 sm:py-4 lg:flex-row lg:items-stretch lg:justify-between">
          <div className="min-w-0 px-5 py-2 lg:flex-1">{blocks.title}</div>
          <div className="w-full lg:w-[30rem] lg:shrink-0">{blocks.counter}</div>
        </div>
      </section>

      {/* Main */}
      <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5">
        {isAdmin && (
          <>
            <section
              id="admin-home-card-config"
              className="mb-6 rounded-2xl border border-estonia-blue/30 bg-white p-4 shadow-sm sm:p-6"
            >
              <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.2em] text-estonia-blue">
                Home card setup
              </div>
              <h2 className="font-display text-2xl uppercase italic text-slate-900">
                Configure rotating stat cards
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {homeCardConfigs.map((config) => (
                  <div
                    key={config.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <input
                      type="checkbox"
                      checked={config.enabled}
                      disabled={savingHomeCardId !== null}
                      onChange={() => void updateHomeCardConfig(config)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-estonia-blue"
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                        {config.group === "totalTop" ? t("nav.totalTop") : t("nav.gameHighs")}
                      </div>
                      <div className="mt-0.5 text-sm font-medium leading-snug text-slate-800">
                        {homeCardLabelMap.get(config.id) ?? config.id}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {homeCardConfigStatus && (
                <p role="status" className="mt-3 text-sm text-red-700">
                  {homeCardConfigStatus}
                </p>
              )}
            </section>

          </>
        )
        }

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_30rem] lg:gap-5">
          <div className="order-2 min-w-0 rounded-xl border border-white/25 p-4 sm:p-5 lg:order-none">
            {blocks.recent}
          </div>
          <aside className="order-1 min-w-0 lg:order-none">{blocks.rotating}</aside>
        </div>
      </main>
    </div>
  );
}

function LeaderPanel({ title, leaders }: { title: string; leaders: RotatingLeaderCard[] }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const count = leaders.length;

  useEffect(() => {
    if (count < 2) return;
    const id = window.setInterval(() => setIndex((current) => (current + 1) % count), 10000);
    return () => window.clearInterval(id);
  }, [count]);

  const active = count > 0 ? leaders[index % count] : null;

  function step(delta: number) {
    setIndex((current) => (current + delta + count) % count);
  }

  return (
    <section className="flex flex-col rounded-xl border border-white/25 bg-white/5 p-4 shadow-sm backdrop-blur-[2px] sm:p-5">
      <div className="grid grid-cols-[1.5rem_1fr_1.5rem] items-center gap-2">
        {count > 1 ? (
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous metric"
            className="h-6 w-6 rounded-full border border-white/30 text-xs text-white/80 transition hover:border-white hover:text-white"
          >
            &lt;
          </button>
        ) : <span />}
        <h3 className="text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">{title}</h3>
        {count > 1 ? (
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next metric"
            className="h-6 w-6 rounded-full border border-white/30 text-xs text-white/80 transition hover:border-white hover:text-white"
          >
            &gt;
          </button>
        ) : <span />}
      </div>

      {active ? (
        <>
          <p className="mt-3 text-center text-xs font-bold uppercase tracking-wide text-sky-200">
            {stripTrailingPeriod(active.title)}
          </p>
          <div className="mt-2 flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <h4 className="w-full truncate text-xl font-bold uppercase leading-tight text-white">
              {active.row.name}
            </h4>
            <div className="font-display text-5xl leading-none text-white">
              {formatLeaderValue(active.value, active.isPercent)}
            </div>
          </div>

          {active.kind === "gameHigh" && (
            <div className="mt-3 grid grid-cols-3 gap-3 border-t border-white/15 pt-3 text-[10px] uppercase tracking-[0.12em]">
              <div className="min-w-0">
                <p className="text-white/50">{t("matches.opponent")}</p>
                <a
                  href={active.matchHref}
                  className="mt-0.5 block truncate font-semibold text-white hover:text-sky-200"
                >
                  {active.opponent}
                </a>
              </div>
              <div className="min-w-0 text-center">
                <p className="text-white/50">{t("matches.competition")}</p>
                <p className="mt-0.5 truncate font-semibold text-white">{active.competition}</p>
              </div>
              <div className="min-w-0 text-right">
                <p className="text-white/50">{t("matches.date")}</p>
                <p className="mt-0.5 truncate font-semibold text-white">{active.matchDate}</p>
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="mt-3 text-sm text-white/60">{t("home.noTopStatData")}</p>
      )}
    </section>
  );
}

function MatchRow({ match, source = "men" }: { match: RecentMatch; source?: HomeSource }) {
  const { t, i18n } = useTranslation();
  const won = match.estonia_sets > match.opponent_sets;
  const currentLanguage = i18n.language?.startsWith("et") ? "et" : "en";
  const opponent =
    currentLanguage === "et" ? match.opponent : (match.opponent_en ?? match.opponent);
  const competition =
    currentLanguage === "et" ? match.competition : (match.competition_en ?? match.competition);
  const city = currentLanguage === "et" ? match.city : (match.city_en ?? match.city);
  const typeBadgeClass = "bg-white/10 text-white/80 ring-1 ring-white/20";
  const typeLabels: Record<string, string> = {
    VM: t("home.tagCompetitive"),
    AM: t("matches.official_match"),
    MAM: t("home.tagNonCompetitive"),
    "—": "Unknown",
  };
  const officialSets = match.match_sets
    .filter((s) => s.set_number <= match.estonia_sets + match.opponent_sets)
    .sort((a, b) => a.set_number - b.set_number);
  const additionalSets = match.has_additional_sets
    ? match.match_sets
        .filter((s) => s.set_number > match.estonia_sets + match.opponent_sets)
        .sort((a, b) => a.set_number - b.set_number)
    : [];
  const matchType = match.vm ? "VM" : match.am ? "AM" : match.mam ? "MAM" : "—";
  const scoreTarget = matchPath(source, match.match_id, matchType === "MAM");
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/[0.04] text-white transition hover:bg-white/[0.07]">
      <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 pb-4 pt-5 sm:gap-6 sm:px-8 sm:pb-5 sm:pt-6">
        <div className="flex min-w-0 flex-col items-center text-center">
          <div className="text-4xl leading-none drop-shadow-lg sm:text-6xl">{getCountryFlag("Estonia")}</div>
          <p className="mt-2 text-xs font-bold uppercase tracking-wide sm:text-base">{t("common.estonia")}</p>
        </div>

        <div className="flex flex-col items-center text-center">
          {competition && (
            <p className="text-[10px] font-semibold uppercase tracking-widest text-sky-200 sm:text-xs">
              {competition}
            </p>
          )}
          <a
            href={scoreTarget}
            className={`font-display mt-0.5 text-4xl leading-none underline-offset-4 hover:underline sm:text-6xl ${won ? "text-white" : "text-red-300"}`}
          >
            {match.estonia_sets}–{match.opponent_sets}
          </a>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
            {officialSets.map((set) => (
              <span
                key={set.set_number}
                className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-white sm:text-xs"
              >
                {formatSetScore(set)}
              </span>
            ))}
          </div>
          {additionalSets.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
              {additionalSets.map((set) => (
                <span
                  key={set.set_number}
                  className="rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 font-mono text-[11px] text-amber-200 sm:text-xs"
                >
                  {formatSetScore(set)}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col items-center text-center">
          <div className="text-4xl leading-none drop-shadow-lg sm:text-6xl">
            {getCountryFlag(match.opponent_en ?? match.opponent)}
          </div>
          <p className="mt-2 w-full truncate text-xs font-bold uppercase tracking-wide sm:text-base">{opponent}</p>
        </div>
      </div>

      <div className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-white/10 bg-black/20 px-4 py-2.5 text-xs text-slate-200 sm:px-8">
        <span className="min-w-0 truncate">
          {new Date(match.match_date).toLocaleDateString(currentLanguage === "et" ? "et-EE" : "en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
          {city ? ` • ${city}` : ""}
        </span>
        <span className={`inline-flex shrink-0 rounded px-2 py-0.5 text-[10px] font-bold uppercase ${typeBadgeClass}`}>
          {typeLabels[matchType]}
        </span>
      </div>
    </div>
  );
}

function EmptyMatches() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-12 text-center">
      <p className="font-display text-xl uppercase italic text-white/60">Archive empty</p>
      <p className="mt-2 text-sm text-white/70">
        No matches have been imported yet. Once match data is added to the database, recent results
        will appear here automatically.
      </p>
    </div>
  );
}

import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Calendar, ChevronDown, Clock, ExternalLink, MapPin, Newspaper, BarChart3 } from "lucide-react";
import { getCountryFlag } from "@/lib/country-flags";
import { getMatchSources, getStatsUrl } from "@/lib/match-sources";
import { bySetNumber, formatSetScore } from "@/lib/set-scores";
import { pickStatsRow } from "@/lib/stats-version";
import { womenMatchOptions, womenMatchStatsOptions } from "@/lib/women.queries";

export const Route = createFileRoute("/women/match/$matchId")({
  loader: ({ context, params }) =>
    Promise.all([
      context.queryClient.ensureQueryData(womenMatchOptions(Number(params.matchId))),
      context.queryClient.ensureQueryData(womenMatchStatsOptions(Number(params.matchId))),
    ]),
  head: () => ({
    meta: [{ title: "Mäng — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  component: WomenMatchPage,
});

type WomenAppearanceRow = Awaited<
  ReturnType<NonNullable<ReturnType<typeof womenMatchStatsOptions>["queryFn"]>>
>[number];

type StatRecord = Record<string, number | string | null>;

type StatColumn = {
  label: string;
  key: string;
  kind?: "pct" | "pm";
};

const POINTS_COLUMNS: StatColumn[] = [
  { label: "PTS", key: "points" },
  { label: "BP", key: "break_points" },
  { label: "W-P", key: "plus_minus", kind: "pm" },
];

const SERVE_COLUMNS: StatColumn[] = [
  { label: "Tot", key: "serve_total" },
  { label: "Err", key: "serve_errors" },
  { label: "Ace", key: "serve_aces" },
];

const RECEPTION_COLUMNS: StatColumn[] = [
  { label: "Tot", key: "reception_total" },
  { label: "Err", key: "reception_errors" },
  { label: "Pos%", key: "reception_positive_pct", kind: "pct" },
  { label: "Exc%", key: "reception_excellent_pct", kind: "pct" },
];

const ATTACK_COLUMNS: StatColumn[] = [
  { label: "Tot", key: "attack_total" },
  { label: "Err", key: "attack_errors" },
  { label: "Blk", key: "attack_blocked" },
  { label: "Exc.", key: "attack_kills" },
  { label: "Exc.%", key: "attack_kill_pct", kind: "pct" },
  { label: "Eff%", key: "attack_efficiency", kind: "pct" },
];

const BLOCK_COLUMNS: StatColumn[] = [{ label: "PTS", key: "block_points" }];

const STAT_SECTIONS = [
  { title: "Points", columns: POINTS_COLUMNS },
  { title: "Serve", columns: SERVE_COLUMNS },
  { title: "Reception", columns: RECEPTION_COLUMNS },
  { title: "Attack", columns: ATTACK_COLUMNS },
  { title: "Block", columns: BLOCK_COLUMNS },
];

const ALL_STAT_COLUMNS = STAT_SECTIONS.flatMap((section) => section.columns);

// Denominator column for each percentage, used to weight team totals.
const PCT_BASE: Record<string, string> = {
  reception_positive_pct: "reception_total",
  reception_excellent_pct: "reception_total",
  attack_kill_pct: "attack_total",
  attack_efficiency: "attack_total",
};

const CELL_CLASS = "px-2 py-3 text-center text-sm text-slate-700";
const TOTAL_CELL_CLASS = "px-2 py-3 text-center text-sm text-slate-900";

function getStatRow(row: WomenAppearanceRow): StatRecord | null {
  return pickStatsRow(row.player_match_stats, "ALL") as StatRecord | null;
}

const toNumber = (value: unknown): number | null => (typeof value === "number" ? value : null);

// Percentages are stored as whole numbers. Attack percentages are computed when the column is empty.
function rowValue(stat: StatRecord | null, key: string): number | null {
  if (!stat) return null;
  const direct = toNumber(stat[key]);
  if (direct != null) return direct;
  const total = toNumber(stat.attack_total);
  if (!total) return null;
  const kills = toNumber(stat.attack_kills) ?? 0;
  if (key === "attack_kill_pct") return (kills / total) * 100;
  if (key === "attack_efficiency") {
    const errors = toNumber(stat.attack_errors);
    const blocked = toNumber(stat.attack_blocked);
    const combined = toNumber(stat.attack_errors_combined);
    if (errors != null && blocked != null) return ((kills - errors - blocked) / total) * 100;
    if (combined != null) return ((kills - combined) / total) * 100;
    return null;
  }
  return null;
}

function setPosition(stat: StatRecord | null, setNumber: number): string | null {
  const value = stat?.[`set${setNumber}_position`];
  return typeof value === "string" && value !== "" ? value : null;
}

// Player cell: "-" for unknown, a hidden zero (same as the men's table), "+" for positive plus/minus.
function renderStat(value: number | null, kind?: "pct" | "pm") {
  if (value == null) return "-";
  if (kind === "pct") return `${Math.round(value)}%`;
  if (value === 0) return <span className="zero-stat">0</span>;
  if (kind === "pm" && value > 0) return `+${value}`;
  return String(value);
}

// Team totals: zero counts are blank, matching the men's table.
function formatTotal(value: number | null, kind?: "pct" | "pm") {
  if (value == null) return "-";
  if (kind === "pct") return `${Math.round(value)}%`;
  if (value === 0) return "";
  if (kind === "pm" && value > 0) return `+${value}`;
  return String(value);
}

// Section groups get a heavier right border; the last group has no border (as on the men's table).
function cellBorder(isLastInGroup: boolean, isLastGroup: boolean) {
  if (isLastGroup) return "";
  return isLastInGroup ? "border-r-2 border-slate-300" : "border-r border-slate-200";
}

function WomenPlayerStatsTable({ rows }: { rows: WomenAppearanceRow[] }) {
  const sorted = [...rows].sort((a, b) => (a.shirt_number ?? 999) - (b.shirt_number ?? 999));
  const statRows = sorted.map((row) => ({ row, stat: getStatRow(row) }));

  const hasSixthSet = statRows.some(({ stat }) => setPosition(stat, 6) != null);
  const setColumns = hasSixthSet ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];
  // Set positions are recorded per match: if any player has one, a player without one did not play.
  const matchHasSetPositions = statRows.some(({ stat }) =>
    setColumns.some((n) => setPosition(stat, n) != null),
  );

  const sumOf = (key: string) => {
    const values = statRows
      .map(({ stat }) => rowValue(stat, key))
      .filter((v): v is number => v != null);
    return values.length === 0 ? null : values.reduce((sum, v) => sum + v, 0);
  };

  // Percentages are weighted by their base count, so the team figure is not an average of player averages.
  const weightedPct = (key: string) => {
    const baseKey = PCT_BASE[key];
    let made = 0;
    let base = 0;
    statRows.forEach(({ stat }) => {
      const pct = rowValue(stat, key);
      const count = toNumber(stat?.[baseKey]);
      if (pct == null || !count) return;
      made += (pct / 100) * count;
      base += count;
    });
    return base === 0 ? null : (made / base) * 100;
  };

  const totalFor = (col: StatColumn) => (col.kind === "pct" ? weightedPct(col.key) : sumOf(col.key));

  const isLastGroup = (sectionIdx: number) => sectionIdx === STAT_SECTIONS.length - 1;

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full min-w-[56rem] border-collapse">
        <colgroup>
          <col className="w-px" />
          <col className="w-px" />
          {setColumns.map((n) => (
            <col key={`set-col-${n}`} className="w-px" />
          ))}
          {ALL_STAT_COLUMNS.map((col) => (
            <col key={`flex-col-${col.key}`} style={{ width: `${100 / ALL_STAT_COLUMNS.length}%` }} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b-2 border-slate-300 bg-slate-50">
            <th className="border-r border-slate-200 px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600">
              #
            </th>
            <th className="border-r-2 border-slate-300 px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-600">
              Player
            </th>
            <th
              colSpan={setColumns.length}
              className="border-r-2 border-slate-300 px-4 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500"
            >
              Sets
            </th>
            {STAT_SECTIONS.map((section, idx) => (
              <th
                key={section.title}
                colSpan={section.columns.length}
                className={`px-4 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-500 ${cellBorder(true, isLastGroup(idx))}`}
              >
                {section.title}
              </th>
            ))}
          </tr>

          <tr className="border-b-2 border-slate-300 bg-slate-50">
            <th className="border-r border-slate-200 px-4 py-1" />
            <th className="border-r-2 border-slate-300 px-4 py-1" />
            {setColumns.map((n, idx) => (
              <th
                key={`set-${n}`}
                className={`px-2 py-1 text-center text-[10px] font-semibold text-slate-600 ${cellBorder(idx === setColumns.length - 1, false)}`}
              >
                {n}
              </th>
            ))}
            {STAT_SECTIONS.map((section, sIdx) =>
              section.columns.map((col, cIdx) => (
                <th
                  key={col.key}
                  className={`px-2 py-1 text-center text-[10px] font-semibold text-slate-600 ${cellBorder(cIdx === section.columns.length - 1, isLastGroup(sIdx))}`}
                >
                  {col.label}
                </th>
              )),
            )}
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {statRows.map(({ row, stat }, idx) => {
            const blankStats = matchHasSetPositions && !setColumns.some((n) => setPosition(stat, n) != null);
            // If a section's total is 0, its empty cells are blank rather than "-".
            const emptySection = (section: (typeof STAT_SECTIONS)[number]) => {
              const totalCol = section.columns.find((c) => c.key.endsWith("_total"));
              return totalCol != null && toNumber(stat?.[totalCol.key]) === 0;
            };

            return (
              <tr
                key={row.appearance_id}
                className={idx % 2 === 0 ? "bg-white [&_.zero-stat]:text-white" : "bg-slate-50 [&_.zero-stat]:text-slate-50"}
              >
                <td className="border-r border-slate-200 px-4 py-3 text-center font-bold text-slate-900">
                  {row.shirt_number || "—"}
                </td>
                <td className="whitespace-nowrap border-r-2 border-slate-300 px-4 py-3 text-left text-sm font-medium text-slate-900">
                  <Link
                    to="/women/players/$playerId"
                    params={{ playerId: String(row.player_id) }}
                    className="hover:text-estonia-blue hover:underline"
                  >
                    {row.players ? `${row.players.first_name} ${row.players.last_name}` : "-"}
                  </Link>
                  {row.player_position_in_match === "LIB" ? " (L)" : ""}
                </td>

                {setColumns.map((n, cIdx) => (
                  <td key={`set-${n}`} className={`${CELL_CLASS} ${cellBorder(cIdx === setColumns.length - 1, false)}`}>
                    {setPosition(stat, n) ?? ""}
                  </td>
                ))}

                {STAT_SECTIONS.map((section, sIdx) =>
                  section.columns.map((col, cIdx) => (
                    <td
                      key={col.key}
                      className={`${CELL_CLASS} ${cellBorder(cIdx === section.columns.length - 1, isLastGroup(sIdx))}`}
                    >
                      {blankStats || (emptySection(section) && rowValue(stat, col.key) == null)
                        ? ""
                        : renderStat(rowValue(stat, col.key), col.kind)}
                    </td>
                  )),
                )}
              </tr>
            );
          })}

          <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
            <td className="border-r border-slate-200 px-4 py-3 text-center text-slate-900">Σ</td>
            <td className="border-r-2 border-slate-300 px-4 py-3 text-left text-slate-900">TOTALS</td>

            {setColumns.map((n, cIdx) => (
              <td
                key={`set-total-${n}`}
                className={`${TOTAL_CELL_CLASS} ${cellBorder(cIdx === setColumns.length - 1, false)}`}
              />
            ))}

            {STAT_SECTIONS.map((section, sIdx) =>
              section.columns.map((col, cIdx) => (
                <td
                  key={`total-${col.key}`}
                  className={`${TOTAL_CELL_CLASS} ${cellBorder(cIdx === section.columns.length - 1, isLastGroup(sIdx))}`}
                >
                  {formatTotal(totalFor(col), col.kind)}
                </td>
              )),
            )}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function WomenMatchPage() {
  const { matchId } = Route.useParams();
  const { t, i18n } = useTranslation();
  const { data: match } = useSuspenseQuery(womenMatchOptions(Number(matchId)));
  const { data: statRows } = useSuspenseQuery(womenMatchStatsOptions(Number(matchId)));

  const currentLanguage = i18n.language?.startsWith("et") ? "et" : "en";
  const opponent = currentLanguage === "et" ? match.opponent : (match.opponent_en ?? match.opponent);
  const competition =
    currentLanguage === "et" ? match.competition : (match.competition_en ?? match.competition);
  const city = currentLanguage === "et" ? match.city : (match.city_en ?? match.city);
  const sourceUrl = getStatsUrl(match);
  const matchSources = getMatchSources(match);

  const setsInOrder = [...(match.match_sets ?? [])].sort(bySetNumber);
  const totalMinutes = setsInOrder.reduce((sum, set) => sum + (set.set_duration ?? 0), 0);

  return (
    <div className="text-slate-900">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="relative overflow-hidden rounded-2xl bg-[#0b1f3a] text-white shadow-lg">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-right"
            style={{ backgroundImage: "url(/match-header-bg.jpg)" }}
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[#0b1f3a]/40 via-[#0f2a52]/20 to-[#13315c]/40" aria-hidden="true" />
          <div className="relative flex items-center justify-between gap-6 px-8 pb-6 pt-8">
            <div className="flex-shrink-0 text-center">
              <div className="text-[4.5rem] leading-none drop-shadow-lg md:text-[7rem]">{getCountryFlag("Estonia")}</div>
              <p className="mt-3 text-lg font-bold uppercase tracking-wide">{t("common.estonia")}</p>
            </div>

            <div className="flex-1 text-center">
              {competition && (
                <p className="text-sm font-semibold uppercase tracking-widest text-sky-200">{competition}</p>
              )}

              <h1 className="font-display mt-1 text-7xl leading-none">{match.estonia_sets}–{match.opponent_sets}</h1>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {setsInOrder.map((set) => (
                  <span
                    key={set.set_number}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-sm ${
                      set.set_number > 5
                        ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
                        : "border-white/15 bg-white/5 text-white"
                    }`}
                  >
                    {formatSetScore(set)}
                  </span>
                ))}
              </div>

              {match.notes && <p className="mt-3 text-xs italic text-slate-300">{match.notes}</p>}
            </div>

            <div className="flex-shrink-0 text-center">
              <div className="text-[4.5rem] leading-none drop-shadow-lg md:text-[7rem]">{getCountryFlag(match.opponent_en ?? match.opponent)}</div>
              <p className="mt-3 text-lg font-bold uppercase tracking-wide">{opponent}</p>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-white/10 bg-black/20 px-8 py-4 text-sm text-slate-200">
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
                  <ChevronDown className="h-6 w-6 shrink-0 transition-transform group-open:rotate-180" strokeWidth={2} aria-hidden="true" />
                </summary>
                <div className="absolute left-1/2 z-10 mt-2 min-w-40 -translate-x-1/2 rounded-lg border border-white/15 bg-[#0b1f3a] py-1 shadow-lg">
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

        <div className="mt-6">
          {statRows.length > 0 ? (
            <WomenPlayerStatsTable rows={statRows} />
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
              {t("matches.womenStatsNotAvailable")}
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link to="/women/matches" className="text-sm text-estonia-blue hover:text-estonia-dark">
            ← {t("nav.matches")}
          </Link>
        </div>
      </div>
    </div>
  );
}

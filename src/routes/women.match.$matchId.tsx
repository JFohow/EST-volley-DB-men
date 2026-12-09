import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { getCountryFlag } from "@/lib/country-flags";
import { getMatchSources, getStatsUrl } from "@/lib/match-sources";
import { bySetNumber, formatSetScore } from "@/lib/set-scores";
import { womenMatchOptions } from "@/lib/women.queries";

export const Route = createFileRoute("/women/match/$matchId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(womenMatchOptions(Number(params.matchId))),
  head: () => ({
    meta: [{ title: "Mäng — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  component: WomenMatchPage,
});

function WomenMatchPage() {
  const { matchId } = Route.useParams();
  const { t, i18n } = useTranslation();
  const { data: match } = useSuspenseQuery(womenMatchOptions(Number(matchId)));

  const currentLanguage = i18n.language?.startsWith("et") ? "et" : "en";
  const opponent = currentLanguage === "et" ? match.opponent : (match.opponent_en ?? match.opponent);
  const competition =
    currentLanguage === "et" ? match.competition : (match.competition_en ?? match.competition);
  const city = currentLanguage === "et" ? match.city : (match.city_en ?? match.city);
  const sourceUrl = getStatsUrl(match);
  const matchSources = getMatchSources(match);

  const setsInOrder = [...(match.match_sets ?? [])].sort(bySetNumber);
  const officialSetScores = setsInOrder
    .filter((set) => set.set_number <= 5)
    .map(formatSetScore)
    .join(" • ");
  const additionalSetScores = setsInOrder
    .filter((set) => set.set_number > 5)
    .map(formatSetScore)
    .join(" • ");

  return (
    <div className="text-slate-900">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between gap-6">
            <div className="flex-shrink-0">
              <div className="text-[5rem] leading-none">{getCountryFlag("Estonia")}</div>
              <p className="mt-2 text-center text-base font-semibold text-slate-700">
                {t("common.estonia")}
              </p>
            </div>

            <div className="flex-1 text-center">
              <h1 className="font-display text-4xl uppercase italic">
                {match.estonia_sets}–{match.opponent_sets}
              </h1>

              {officialSetScores && (
                <div className="mt-2 text-sm font-mono text-slate-700">{officialSetScores}</div>
              )}

              {additionalSetScores && (
                <div className="mt-1 text-xs italic text-amber-600">+ {additionalSetScores}</div>
              )}

              <p className="mt-4 text-sm font-semibold text-slate-700">
                {new Date(match.match_date).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </p>

              <p className="mt-2 text-sm text-slate-600">{competition}</p>

              {city && <p className="text-sm text-slate-500">📍 {city}</p>}

              <div className="mt-3 text-xs">
                {sourceUrl ? (
                  <a
                    href={sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-estonia-blue hover:text-estonia-dark"
                  >
                    📊 {t("matches.sourceLink")}
                    <span className="ml-1">↗</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center text-slate-500">
                    📊 {t("matches.sourceLink")}: N/A
                  </span>
                )}
                {matchSources.length > 0 && (
                  <div className="mt-1 text-slate-600">
                    {t("matches.sourcesLabel")}{" "}
                    {matchSources.map((source, index) => (
                      <span key={source.number}>
                        {index > 0 && " "}
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-estonia-blue hover:text-estonia-dark"
                        >
                          [{source.number}]
                        </a>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {match.notes && <p className="mt-3 text-xs italic text-slate-500">{match.notes}</p>}
            </div>

            <div className="flex-shrink-0 text-center">
              <div className="text-[5rem] leading-none">{getCountryFlag(opponent)}</div>
              <p className="mt-2 text-center text-base font-semibold uppercase text-slate-700">
                {opponent}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
          {t("matches.womenStatsNotAvailable")}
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

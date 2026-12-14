import { createFileRoute } from "@tanstack/react-router";
import { DataSourceContext } from "@/lib/data-source";
import { gameHighsOptions, matchTeamTotalsOptions } from "@/lib/game-highs.queries";
import { GameHighsError, GameHighsPage } from "@/routes/game-highs";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";

export const Route = createFileRoute("/women/game-highs")({
  validateSearch: (search: Record<string, unknown>): { view: "players" | "team" } => ({
    view: search.view === "team" ? "team" : "players",
  }),
  head: () => ({
    meta: [{ title: "Records — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(gameHighsOptions("women")),
      context.queryClient.ensureQueryData(matchTeamTotalsOptions("women")),
    ]),
  component: () => (
    <DataSourceContext.Provider value="women">
      <div className="min-h-full" style={HOME_HERO_BACKGROUND}>
        <GameHighsPage />
      </div>
    </DataSourceContext.Provider>
  ),
  errorComponent: GameHighsError,
});

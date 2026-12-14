import { createFileRoute } from "@tanstack/react-router";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";
import { homeCardConfigOptions } from "@/lib/home-card-config";
import { homeSummaryOptions, recentMatchesOptions } from "@/lib/home.queries";
import { gameHighsOptions } from "@/lib/game-highs.queries";
import { totalTopOptions } from "@/lib/total-top.queries";
import { HomeError, HomePage } from "@/routes/men";

export const Route = createFileRoute("/women/")({
  head: () => ({
    meta: [
      { title: "Eesti naiskond — Eesti Võrkpall DB" },
      {
        name: "description",
        content:
          "Every match. Every set. Every appearance. The searchable historical archive of the Estonia Women's National Volleyball Team.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(homeSummaryOptions("women")),
      context.queryClient.ensureQueryData(totalTopOptions("women")),
      context.queryClient.ensureQueryData(gameHighsOptions("women")),
      context.queryClient.ensureQueryData(homeCardConfigOptions("women")),
      context.queryClient.ensureQueryData(recentMatchesOptions("official", "women")),
    ]),
  component: () => (
    <div className="min-h-full" style={HOME_HERO_BACKGROUND}>
      <HomePage source="women" />
    </div>
  ),
  errorComponent: HomeError,
});

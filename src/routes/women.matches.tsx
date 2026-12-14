import { createFileRoute } from "@tanstack/react-router";
import { allMatchesOptions } from "@/lib/matches.queries";
import { MatchesError, MatchesPage } from "@/routes/matches";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";

export const Route = createFileRoute("/women/matches")({
  head: () => ({
    meta: [
      { title: "Mängud — Eesti naiskond — Eesti Võrkpall DB" },
      {
        name: "description",
        content:
          "Complete archive of Estonia Women's National Volleyball Team matches: dates, opponents, competitions, and set scores.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(allMatchesOptions("women")),
  component: () => (
    <div className="min-h-full" style={HOME_HERO_BACKGROUND}>
      <MatchesPage source="women" />
    </div>
  ),
  errorComponent: MatchesError,
});

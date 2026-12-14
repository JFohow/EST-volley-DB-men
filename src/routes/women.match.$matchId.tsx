import { createFileRoute } from "@tanstack/react-router";
import { matchOptions } from "@/lib/match-stats.queries";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";
import { MatchStatsPage } from "@/routes/match/$matchId";

export const Route = createFileRoute("/women/match/$matchId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(matchOptions(Number(params.matchId), "women")),
  head: () => ({
    meta: [{ title: "Mäng — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  component: WomenMatchRoute,
});

function WomenMatchRoute() {
  const { matchId } = Route.useParams();
  return (
    <div className="min-h-full" style={HOME_HERO_BACKGROUND}>
      <MatchStatsPage matchId={Number(matchId)} source="women" />
    </div>
  );
}

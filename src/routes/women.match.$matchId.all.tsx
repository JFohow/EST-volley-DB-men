import { createFileRoute } from "@tanstack/react-router";
import { matchOptions } from "@/lib/match-stats.queries";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";
import { MatchStatsAllPage } from "@/routes/match/$matchId/all";

export const Route = createFileRoute("/women/match/$matchId/all")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(matchOptions(Number(params.matchId), "women")),
  head: () => ({
    meta: [{ title: "Mäng — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  component: WomenMatchAllRoute,
});

function WomenMatchAllRoute() {
  const { matchId } = Route.useParams();
  return (
    <div className="min-h-full" style={HOME_HERO_BACKGROUND}>
      <MatchStatsAllPage matchId={Number(matchId)} source="women" />
    </div>
  );
}

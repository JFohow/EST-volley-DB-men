import { createFileRoute } from "@tanstack/react-router";
import { playerOptions } from "@/lib/players.queries";
import { PlayerProfile } from "@/routes/players/$playerId";

export const Route = createFileRoute("/women/players/$playerId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(playerOptions(Number(params.playerId), "women")),
  head: () => ({
    meta: [{ title: "Mängija — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  component: WomenPlayerPage,
});

function WomenPlayerPage() {
  const { playerId } = Route.useParams();
  return <PlayerProfile playerId={Number(playerId)} source="women" />;
}

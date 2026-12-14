import { Outlet, createFileRoute, useMatch } from "@tanstack/react-router";
import { playersOptions } from "@/lib/players.queries";
import { PlayersPage } from "@/routes/players/index";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";

function WomenPlayersLayout() {
  const isProfile = useMatch({ from: "/women/players/$playerId", shouldThrow: false });
  return (
    <div className="min-h-full" style={HOME_HERO_BACKGROUND}>
      {isProfile ? <Outlet /> : <PlayersPage source="women" />}
    </div>
  );
}

export const Route = createFileRoute("/women/players")({
  head: () => ({
    meta: [
      { title: "Mängijad — Eesti naiskond — Eesti Võrkpall DB" },
      {
        name: "description",
        content: "Players of the Estonia Women's National Volleyball Team.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(playersOptions("women")),
  component: WomenPlayersLayout,
});

import { createFileRoute } from "@tanstack/react-router";
import { playersOptions } from "@/lib/players.queries";
import { PlayersPage } from "@/routes/players/index";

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
  component: () => <PlayersPage source="women" />,
});

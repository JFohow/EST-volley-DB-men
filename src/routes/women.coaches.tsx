import { createFileRoute } from "@tanstack/react-router";
import { coachesOptions } from "@/lib/coaches.queries";
import { CoachesPage } from "@/routes/coaches";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";

export const Route = createFileRoute("/women/coaches")({
  head: () => ({
    meta: [
      { title: "Treenerid — Eesti naiskond — Eesti Võrkpall DB" },
      {
        name: "description",
        content: "Coaches of the Estonia Women's National Volleyball Team.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(coachesOptions("women")),
  component: () => (
    <div className="min-h-full" style={HOME_HERO_BACKGROUND}>
      <CoachesPage source="women" />
    </div>
  ),
});

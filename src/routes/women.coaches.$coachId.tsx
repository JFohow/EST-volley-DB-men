import { createFileRoute } from "@tanstack/react-router";
import { coachOptions } from "@/lib/coaches.queries";
import { CoachPage } from "@/routes/coaches/$coachId";

export const Route = createFileRoute("/women/coaches/$coachId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(coachOptions(Number(params.coachId), "women")),
  head: () => ({
    meta: [{ title: "Treener — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  component: WomenCoachRoute,
});

function WomenCoachRoute() {
  const { coachId } = Route.useParams();
  return <CoachPage coachId={Number(coachId)} source="women" />;
}

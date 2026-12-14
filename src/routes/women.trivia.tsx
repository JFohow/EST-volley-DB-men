import { createFileRoute } from "@tanstack/react-router";
import { DataSourceContext } from "@/lib/data-source";
import { triviaOptions } from "@/lib/trivia.queries";
import { TriviaPage } from "@/routes/trivia";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";

export const Route = createFileRoute("/women/trivia")({
  head: () => ({
    meta: [{ title: "Trivia — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(triviaOptions("women")),
  component: () => (
    <DataSourceContext.Provider value="women">
      <div className="min-h-full" style={HOME_HERO_BACKGROUND}>
        <TriviaPage />
      </div>
    </DataSourceContext.Provider>
  ),
});

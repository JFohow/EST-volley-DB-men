import { createFileRoute } from "@tanstack/react-router";
import { DataSourceContext } from "@/lib/data-source";
import { totalTopOptions } from "@/lib/total-top.queries";
import { TotalTopError, TotalTopPage } from "@/routes/total-top";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";

export const Route = createFileRoute("/women/total-top")({
  head: () => ({
    meta: [{ title: "Total tops — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(totalTopOptions("women")),
  component: () => (
    <DataSourceContext.Provider value="women">
      <div className="min-h-full" style={HOME_HERO_BACKGROUND}>
        <TotalTopPage />
      </div>
    </DataSourceContext.Provider>
  ),
  errorComponent: TotalTopError,
});

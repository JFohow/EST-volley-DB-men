import { createFileRoute } from "@tanstack/react-router";
import { DataSourceContext } from "@/lib/data-source";
import { statisticsOptions } from "@/lib/statistics.queries";
import { StatisticsPage } from "@/routes/statistics";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";

export const Route = createFileRoute("/women/statistics")({
  loader: ({ context }) => context.queryClient.ensureQueryData(statisticsOptions("women")),
  component: () => (
    <DataSourceContext.Provider value="women">
      <div className="min-h-full" style={HOME_HERO_BACKGROUND}>
        <StatisticsPage />
      </div>
    </DataSourceContext.Provider>
  ),
});

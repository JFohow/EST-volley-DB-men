import { createContext, useContext } from "react";

export type DataSource = "men" | "women";

export const DataSourceContext = createContext<DataSource>("men");

export function useDataSource(): DataSource {
  return useContext(DataSourceContext);
}

export function matchPath(source: DataSource, matchId: number, withAllSets = false): string {
  if (source === "women") return `/women/match/${matchId}`;
  return withAllSets ? `/match/${matchId}/all` : `/match/${matchId}`;
}

export function playerPath(source: DataSource, playerId: number): string {
  return source === "women" ? `/women/players/${playerId}` : `/players/${playerId}`;
}

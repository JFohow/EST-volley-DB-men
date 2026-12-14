import { createContext, useContext } from "react";

export type DataSource = "men" | "women";

export const DataSourceContext = createContext<DataSource>("men");

export function useDataSource(): DataSource {
  return useContext(DataSourceContext);
}

export function matchPath(source: DataSource, matchId: number, withAllSets = false): string {
  const base = source === "women" ? `/women/match/${matchId}` : `/match/${matchId}`;
  return withAllSets ? `${base}/all` : base;
}

export function playerPath(source: DataSource, playerId: number): string {
  return source === "women" ? `/women/players/${playerId}` : `/players/${playerId}`;
}

import { queryOptions } from "@tanstack/react-query";
import { womenSupabase } from "@/integrations/supabase/women-client";

export function womenMatchOptions(matchId: number) {
  return queryOptions({
    queryKey: ["women-match", matchId],
    queryFn: async () => {
      const { data, error } = await womenSupabase
        .from("matches")
        .select("*, match_sets(*)")
        .eq("match_id", matchId)
        .single();

      if (error) throw error;
      return data;
    },
  });
}

export function womenPlayerOptions(playerId: number) {
  return queryOptions({
    queryKey: ["women-player", playerId],
    queryFn: async () => {
      const { data, error } = await womenSupabase
        .from("players")
        .select("*")
        .eq("player_id", playerId)
        .single();

      if (error) throw error;
      return data;
    },
  });
}

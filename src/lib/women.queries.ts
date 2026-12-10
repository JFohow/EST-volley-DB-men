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

export function womenMatchStatsOptions(matchId: number) {
  return queryOptions({
    queryKey: ["women-match-stats", matchId],
    queryFn: async () => {
      const { data, error } = await womenSupabase
        .from("appearances")
        .select(
          `
          appearance_id,
          player_id,
          shirt_number,
          player_position_in_match,
          sets_played_all,
          sets_started_all,
          on_the_bench_all,
          players (first_name, last_name),
          player_match_stats (*)
        `,
        )
        .eq("match_id", matchId);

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

import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { womenSupabase } from "@/integrations/supabase/women-client";

export type CoachSource = "men" | "women";

function clientFor(source: CoachSource) {
    return source === "women" ? womenSupabase : supabase;
}

export type CoachListItem = {
    coach_id: number;
    first_name: string;
    last_name: string;
    photo_url: string | null;

    vmMatches: number;
    vmWinPct: number;

    amMatches: number;
    amWinPct: number;

    mamMatches: number;
    mamWinPct: number;

    allMatches: number;
    allWinPct: number;
};

async function fetchCoaches(source: CoachSource): Promise<CoachListItem[]> {
    const client = clientFor(source);

    const { data: coaches, error: coachesError } = await client
        .from("coaches")
        .select("*");

    if (coachesError) throw coachesError;

    const { data: matches, error: matchesError } = await client
        .from("matches")
        .select(`
      coach_id,
      estonia_sets,
      opponent_sets,
      vm,
      am,
      mam
    `);

    if (matchesError) throw matchesError;

    return (coaches ?? [])
        .map((coach) => {
            const coachMatches = (matches ?? []).filter(
                (m) => m.coach_id === coach.coach_id
            );

            const vmMatches = coachMatches.filter((m) => m.vm);

            const vmWins = vmMatches.filter(
                (m) => (m.estonia_sets ?? 0) > (m.opponent_sets ?? 0)
            ).length;

            const amMatches = coachMatches.filter((m) => m.am);

            const amWins = amMatches.filter(
                (m) => (m.estonia_sets ?? 0) > (m.opponent_sets ?? 0)
            ).length;

            const mamMatches = coachMatches.filter((m) => m.mam === true);

            const mamWins = mamMatches.filter(
                (m) => (m.estonia_sets ?? 0) > (m.opponent_sets ?? 0)
            ).length;

            const allMatches = coachMatches;

            const allWins = allMatches.filter(
                (m) => (m.estonia_sets ?? 0) > (m.opponent_sets ?? 0)
            ).length;

            return {
                coach_id: coach.coach_id,
                first_name: coach.first_name,
                last_name: coach.last_name,
                photo_url: coach.photo_url,

                vmMatches: vmMatches.length,
                vmWinPct:
                    vmMatches.length > 0
                        ? Math.round((vmWins / vmMatches.length) * 1000) / 10
                        : 0,

                amMatches: amMatches.length,
                amWinPct:
                    amMatches.length > 0
                        ? Math.round((amWins / amMatches.length) * 1000) / 10
                        : 0,

                mamMatches: mamMatches.length,
                mamWinPct:
                    mamMatches.length > 0
                        ? Math.round((mamWins / mamMatches.length) * 1000) / 10
                        : 0,

                allMatches: allMatches.length,
                allWinPct:
                    allMatches.length > 0
                        ? Math.round((allWins / allMatches.length) * 1000) / 10
                        : 0,
            };
        })
        .sort((a, b) => b.amMatches - a.amMatches);
}

export const coachesOptions = (source: CoachSource = "men") =>
    queryOptions({
        queryKey: ["coaches", source],
        queryFn: () => fetchCoaches(source),
    });

export type CoachDetails = {
    coach_id: number;
    first_name: string;
    last_name: string;
    photo_url: string | null;
    birth_date: string | null;
    birth_country: string | null;
    debut_date: string | null;
    nationality?: string | null;
    nationality_en?: string | null;
    date_of_death?: string | null;
};

export type CoachMatch = {
    match_id: number;
    match_date: string;
    opponent: string;
    opponent_en: string | null;
    competition: string | null;
    competition_en: string | null;
    estonia_sets: number;
    opponent_sets: number;
    vm: boolean | null;
    am: boolean | null;
    mam: boolean | null;
};

export type CoachPageData = {
    coach: CoachDetails;
    matches: CoachMatch[];
    lastMatchDate: string | null;
};

async function fetchCoach(coachId: number, source: CoachSource): Promise<CoachPageData> {
    const client = clientFor(source);

    const { data: coach, error: coachError } = await client
        .from("coaches")
        .select("*")
        .eq("coach_id", coachId)
        .single();

    if (coachError) throw coachError;

    const { data: matches, error: matchesError } = await client
        .from("matches")
        .select(`
            match_id,
            match_date,
            opponent,
            opponent_en,
            competition,
            competition_en,
            estonia_sets,
            opponent_sets,
            vm,
            am,
            mam
        `)
        .eq("coach_id", coachId)
        .order("match_date", { ascending: false });

    if (matchesError) throw matchesError;

    const lastMatchDate = matches && matches.length > 0 ? matches[0].match_date : null;

    return {
        coach: {
            ...coach,
            birth_country: null,
            debut_date: null,
        },
        matches: matches || [],
        lastMatchDate,
    };
}

export const coachOptions = (coachId: number, source: CoachSource = "men") =>
    queryOptions({
        queryKey: ["coach", source, coachId],
        queryFn: () => fetchCoach(coachId, source),
    });
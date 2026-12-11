import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { womenSupabase } from "@/integrations/supabase/women-client";
import { womenPlayerOptions } from "@/lib/women.queries";
import { calculateAge, formatDateDMY } from "@/lib/format-date";
import { InfoCard } from "@/routes/players/$playerId";

export const Route = createFileRoute("/women/players/$playerId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(womenPlayerOptions(Number(params.playerId))),
  head: () => ({
    meta: [{ title: "Mängija — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  component: WomenPlayerPage,
});

const positionLabels: Record<string, string> = {
  SET: "Setter",
  OPP: "Opposite",
  OH: "Outside Hitter",
  MB: "Middle Blocker",
  LIB: "Libero",
};

function WomenPlayerPage() {
  const { playerId } = Route.useParams();
  const { t } = useTranslation();
  const { data: player } = useSuspenseQuery(womenPlayerOptions(Number(playerId)));

  const age = calculateAge(player.birth_date, player.date_of_death);
  const localizedPosition = positionLabels[player.position ?? ""] ?? player.position ?? "N/A";
  const birthPlace = player.place_of_birth
    ? `${player.place_of_birth}${player.birth_county ? `, ${player.birth_county}` : ""}`
    : "N/A";

  return (
    <div>
      <header className="bg-estonia-dark px-4 py-10 text-white sm:px-6 sm:py-12 lg:px-14">
        <div className="mx-auto max-w-[1480px]">
          <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)_320px] xl:grid-cols-[240px_minmax(0,1fr)_360px] xl:gap-8">
            <PlayerPhoto
              playerId={player.player_id}
              firstName={player.first_name}
              lastName={player.last_name}
            />

            <div>
              <h1 className="text-center font-display text-4xl uppercase sm:text-5xl lg:text-left">
                {player.first_name} {player.last_name}
                {player.previous_last_name ? (
                  <span className="ml-3 text-2xl not-italic text-white/60 sm:text-3xl">
                    ({player.previous_last_name.toUpperCase()})
                  </span>
                ) : null}
              </h1>

              <div className="mt-6 grid gap-x-10 gap-y-4 text-white/80 md:grid-cols-2">
                <div className="space-y-5">
                  <ProfileField label={t("players.position")} value={`🏐 ${localizedPosition}`} />
                  <ProfileField
                    label={t("players.height")}
                    value={`📏 ${player.height_cm ? `${player.height_cm} cm` : "N/A"}`}
                  />
                  <ProfileField
                    label={player.date_of_death ? t("players.birth_and_death_date") : t("players.birth_date")}
                    value={`🎂 ${
                      player.birth_date ? formatDateDMY(player.birth_date) : "N/A"
                    }${player.date_of_death ? ` – ${formatDateDMY(player.date_of_death)}` : ""}${
                      age !== null ? ` (${age})` : ""
                    }`}
                  />
                </div>

                <div className="space-y-5">
                  <ProfileField label={t("players.place_of_birth")} value={`📍 ${birthPlace}`} />
                  <ProfileField label={t("players.handedness")} value={`✋ ${player.handedness ?? "N/A"}`} />
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:justify-self-end lg:w-full lg:max-w-[360px]">
              <InfoCard title={t("players.national_team_debut")} />
              <InfoCard title={t("players.last_match")} />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1480px] px-4 py-8 sm:px-6 sm:py-10 lg:px-14">
        <section className="mb-10 rounded-3xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500 shadow-sm">
          {t("matches.womenStatsNotAvailable")}
        </section>

        <div className="text-center">
          <Link to="/women/players" className="text-sm font-semibold text-estonia-blue hover:text-estonia-dark">
            ← {t("nav.players")}
          </Link>
        </div>
      </main>
    </div>
  );
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-widest text-white/50">{label}</div>
      <div className="mt-1">{value}</div>
    </div>
  );
}

function PlayerPhoto({
  playerId,
  firstName,
  lastName,
}: {
  playerId: number;
  firstName: string;
  lastName: string;
}) {
  const [showFallback, setShowFallback] = useState(false);
  const { data } = womenSupabase.storage.from("player-photos").getPublicUrl(`${playerId}.jpg`);

  if (showFallback) {
    return (
      <div className="mx-auto grid h-56 w-44 place-items-center rounded-2xl border-2 border-white/20 bg-white/5 text-4xl font-bold sm:h-64 sm:w-48 lg:mx-0">
        {firstName[0]}
        {lastName[0]}
      </div>
    );
  }

  return (
    <img
      src={data.publicUrl}
      alt={`${firstName} ${lastName}`}
      className="mx-auto h-56 w-44 rounded-2xl border-2 border-white/20 object-cover sm:h-64 sm:w-48 lg:mx-0"
      onError={() => setShowFallback(true)}
    />
  );
}

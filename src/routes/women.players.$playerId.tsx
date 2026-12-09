import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { womenSupabase } from "@/integrations/supabase/women-client";
import { womenPlayerOptions } from "@/lib/women.queries";

export const Route = createFileRoute("/women/players/$playerId")({
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(womenPlayerOptions(Number(params.playerId))),
  head: () => ({
    meta: [{ title: "Mängija — Eesti naiskond — Eesti Võrkpall DB" }],
  }),
  component: WomenPlayerPage,
});

function WomenPlayerPage() {
  const { playerId } = Route.useParams();
  const { t, i18n } = useTranslation();
  const { data: player } = useSuspenseQuery(womenPlayerOptions(Number(playerId)));

  const fullName = `${player.first_name} ${player.last_name}`;
  const birthDate = player.birth_date
    ? new Date(player.birth_date).toLocaleDateString(i18n.language?.startsWith("et") ? "et-EE" : "en-GB")
    : null;
  const birthPlace = [player.place_of_birth, player.birth_county].filter(Boolean).join(", ");

  return (
    <div className="text-slate-900">
      <div className="mx-auto max-w-4xl px-6 py-10">
        <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <PlayerPhoto
              playerId={player.player_id}
              firstName={player.first_name}
              lastName={player.last_name}
            />

            <div className="text-center sm:text-left">
              <h1 className="font-display text-4xl uppercase italic">
                {fullName}
                {player.previous_last_name ? (
                  <span className="ml-2 text-2xl font-normal not-italic text-slate-500">
                    ({player.previous_last_name.toUpperCase()})
                  </span>
                ) : null}
              </h1>
              {player.position && (
                <p className="mt-2 text-sm uppercase tracking-wider text-slate-500">{player.position}</p>
              )}
            </div>
          </div>

          <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
            <ProfileField label={t("players.profile.position")} value={player.position} />
            <ProfileField label={t("players.profile.birthDate")} value={birthDate} />
            <ProfileField label={t("players.profile.birthPlace")} value={birthPlace || null} />
            <ProfileField
              label={t("players.profile.height")}
              value={player.height_cm ? `${player.height_cm} cm` : null}
            />
            <ProfileField label={t("players.profile.handedness")} value={player.handedness} />
          </dl>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
          {t("matches.womenStatsNotAvailable")}
        </div>

        <div className="mt-6 text-center">
          <Link to="/women/players" className="text-sm text-estonia-blue hover:text-estonia-dark">
            ← {t("nav.players")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ProfileField({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-slate-500">{label}</dt>
      <dd className="mt-1 font-semibold">{value ?? "—"}</dd>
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
      <div className="grid h-28 w-28 flex-shrink-0 place-items-center rounded-full bg-estonia-dark text-2xl font-bold text-white">
        {firstName[0]}
        {lastName[0]}
      </div>
    );
  }

  return (
    <img
      src={data.publicUrl}
      alt={`${firstName} ${lastName}`}
      className="h-28 w-28 flex-shrink-0 rounded-full object-cover"
      onError={() => setShowFallback(true)}
    />
  );
}

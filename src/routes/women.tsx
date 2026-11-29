import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/women")({
  head: () => ({
    meta: [
      { title: "Estonian Women's National Volleyball Team Statistical Database" },
      {
        name: "description",
        content: "Statistical database of the Estonian women's national volleyball team (in progress).",
      },
    ],
  }),
  component: WomenHomePage,
});

function WomenHomePage() {
  const { t } = useTranslation();

  const tiles = [t("home.totalMatches"), t("home.totalPlayers")];

  return (
    <main className="bg-white">
      <section className="mx-auto max-w-5xl px-4 pb-10 pt-16 text-center sm:pt-24">
        <h1 className="font-display text-4xl uppercase leading-tight text-estonia-dark sm:text-6xl">
          {t("preview.women")}
        </h1>
        <p className="mt-6 text-lg text-slate-600 sm:text-xl">{t("preview.womenNotice")}</p>
      </section>

      <section className="mx-auto grid max-w-4xl gap-6 px-4 pb-24 sm:grid-cols-2">
        {tiles.map((label) => (
          <div key={label} className="rounded-2xl bg-estonia-dark px-6 py-8 text-center text-white shadow-lg">
            <div className="font-display text-5xl">—</div>
            <div className="mt-2 text-sm font-semibold uppercase tracking-wide">{label}</div>
          </div>
        ))}
      </section>
    </main>
  );
}

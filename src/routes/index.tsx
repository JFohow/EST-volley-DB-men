import { Link, createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { LanguageSwitch } from "@/components/site-nav";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Estonian Volleyball National Teams Statistical Database" },
      {
        name: "description",
        content:
          "Every match. Every set. If the statistics exist, they are here. Men's and women's national team statistical database.",
      },
    ],
  }),
  component: PreviewPage,
});

const cardClass =
  "group block h-full rounded-2xl bg-estonia-dark px-2 py-4 text-center text-white shadow-lg transition hover:-translate-y-1 hover:shadow-xl sm:px-8 sm:py-8";

function PreviewPage() {
  const { t } = useTranslation();

  return (
    <main className="flex min-h-screen flex-col bg-white">
      <header className="px-4 pt-6 text-center sm:pt-10">
        <h1 className="mx-auto max-w-4xl font-display text-3xl uppercase italic leading-tight text-estonia-dark sm:text-5xl">
          {t("preview.title")}
          <span className="block text-estonia-blue">{t("preview.titleAccent")}</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-slate-600 sm:text-base">
          {t("home.subtitle")}
        </p>
      </header>

      <section className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-4 px-4 pb-8 pt-8 md:grid-cols-2 md:gap-8 sm:pb-12 sm:pt-10">
        <div>
          <Link to="/men" className={cardClass}>
            <div className="flex h-[9.5rem] w-full items-center justify-center md:h-[12.5rem]">
              <img
                src="/team-icon-men.png"
                alt=""
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <h2 className="mt-2 font-display text-base uppercase sm:mt-3 sm:text-2xl">{t("preview.men")}</h2>
          </Link>
        </div>

        <div>
          <Link to="/women" className={cardClass}>
            <div className="flex h-[9.5rem] w-full items-center justify-center md:h-[12.5rem]">
              <img
                src="/team-icon-women.png"
                alt=""
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <h2 className="mt-2 font-display text-base uppercase sm:mt-3 sm:text-2xl">{t("preview.women")}</h2>
          </Link>
        </div>
      </section>

      <section className="flex justify-center pb-6 sm:pb-8">
        <LanguageSwitch variant="light" />
      </section>

      <footer className="mt-auto border-t border-slate-200 py-4 text-center text-sm text-slate-500">
        © Fohow 2026
      </footer>
    </main>
  );
}

import { Link, useLocation } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";

function TeamSwitcher() {
  const { t } = useTranslation();
  const pathname = useLocation({ select: (location) => location.pathname });
  const isWomen = pathname.startsWith("/women");
  const menuLinkClass =
    "block whitespace-nowrap px-4 py-2 text-xs font-medium uppercase tracking-wide transition-colors hover:bg-white/10 hover:text-estonia-blue sm:text-sm";

  return (
    <div className="group relative">
      <button
        type="button"
        aria-haspopup="menu"
        className="flex items-center gap-2 font-display text-xl uppercase tracking-tight sm:text-2xl"
      >
        <span>{isWomen ? t("preview.women") : t("preview.men")}</span>
        <span aria-hidden="true" className="text-xs opacity-70">
          ▾
        </span>
      </button>
      <div className="invisible absolute left-0 top-full z-50 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        <div className="flex flex-col rounded-b-md bg-estonia-dark pb-2 shadow-lg">
          <Link to="/men" className={menuLinkClass}>
            {t("preview.men")}
          </Link>
          <Link to="/women" className={menuLinkClass}>
            {t("preview.women")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function GameHighsMenu() {
  const { t } = useTranslation();
  const menuLinkClass =
    "block whitespace-nowrap px-4 py-2 text-xs font-medium uppercase tracking-wide transition-colors hover:bg-white/10 hover:text-estonia-blue sm:text-sm";

  return (
    <div className="group relative">
      <Link
        to="/game-highs"
        search={{ view: "players" }}
        className="transition-colors hover:text-estonia-blue"
        activeProps={{ className: "text-estonia-blue" }}
      >
        {t("nav.gameHighs")}
      </Link>
      <div className="invisible absolute left-0 top-full z-50 pt-3 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        <div className="rounded-md border border-white/10 bg-estonia-dark py-2 shadow-lg">
          <Link to="/game-highs" search={{ view: "players" }} className={menuLinkClass}>
            {t("nav.gameHighsByPlayers")}
          </Link>
          <Link to="/game-highs" search={{ view: "team" }} className={menuLinkClass}>
            {t("nav.gameHighsByNation")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function SiteNav() {
  const { t } = useTranslation();
  const pathname = useLocation({ select: (location) => location.pathname });
  const isWomen = pathname.startsWith("/women");

  return (
    <nav className="sticky top-0 z-50 bg-estonia-dark text-white shadow-lg">
      <div className="flex flex-wrap items-center gap-4 px-4 py-3 sm:px-6 sm:py-4">
        <TeamSwitcher />
        <div className="order-3 w-full sm:order-none sm:w-auto">
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium uppercase tracking-wide opacity-80 sm:gap-6 sm:text-sm">
            <Link
              to={isWomen ? "/women/matches" : "/matches"}
              className="transition-colors hover:text-estonia-blue"
              activeProps={{ className: "text-estonia-blue" }}
            >
              {t("nav.matches")}
            </Link>

            {isWomen ? (
              <Link
                to="/women/players"
                className="transition-colors hover:text-estonia-blue"
                activeProps={{ className: "text-estonia-blue" }}
              >
                {t("nav.players")}
              </Link>
            ) : null}

            {isWomen ? null : (
              <>
                <Link
                  to="/players"
                  className="transition-colors hover:text-estonia-blue"
                  activeProps={{ className: "text-estonia-blue" }}
                >
                  {t("nav.players")}
                </Link>

                <Link
                  to="/coaches"
                  className="transition-colors hover:text-estonia-blue"
                  activeProps={{ className: "text-estonia-blue" }}
                >
                  {t("nav.coaches")}
                </Link>

                <GameHighsMenu />

                <Link
                  to="/total-top"
                  className="transition-colors hover:text-estonia-blue"
                  activeProps={{ className: "text-estonia-blue" }}
                >
                  {t("nav.totalTop")}
                </Link>

                <Link
                  to="/statistics"
                  className="transition-colors hover:text-estonia-blue"
                  activeProps={{ className: "text-estonia-blue" }}
                >
                  {t("nav.statistics")}
                </Link>

                <Link
                  to="/trivia"
                  className="transition-colors hover:text-estonia-blue"
                  activeProps={{ className: "text-estonia-blue" }}
                >
                  {t("nav.trivia")}
                </Link>
              </>
            )}
          </div>
        </div>

        <LanguageSwitch variant="nav" />
      </div>
    </nav>
  );
}

const LANGUAGE_OPTIONS = [
  { code: "et", label: "🇪🇪 ET" },
  { code: "en", label: "🇬🇧 EN" },
] as const;

export function LanguageSwitch({ variant = "nav" }: { variant?: "nav" | "light" }) {
  const { i18n: i18nInstance } = useTranslation();
  const isNav = variant === "nav";

  return (
    <div
      className={`flex items-center gap-2 rounded-full border px-2 py-1 ${
        isNav ? "ml-auto border-white/20 bg-white/5" : "border-slate-300 bg-white"
      }`}
    >
      {LANGUAGE_OPTIONS.map((option) => {
        const isActive = i18nInstance.language === option.code;
        const activeClass = isNav ? "bg-estonia-blue text-white" : "bg-estonia-dark text-white";
        const idleClass = isNav ? "hover:bg-white/10" : "text-slate-700 hover:bg-slate-100";

        return (
          <button
            key={option.code}
            onClick={() => i18n.changeLanguage(option.code)}
            className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs transition ${
              isActive ? activeClass : idleClass
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 py-4 text-center text-sm text-slate-500">
      © Fohow 2026
    </footer>
  );
}

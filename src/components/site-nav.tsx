import { Link, useLocation } from "@tanstack/react-router";
import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  ExternalLink,
  ListOrdered,
  Mars,
  Trophy,
  Users,
  Venus,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type { CSSProperties } from "react";
import i18n from "@/i18n";
import { HOME_HERO_BACKGROUND } from "@/lib/home-hero-style";

const CLUB_STATS_URL = "https://estvolley.lovable.app/";

function TeamSwitcher() {
  const { t } = useTranslation();
  const pathname = useLocation({ select: (location) => location.pathname });
  const isWomen = pathname.startsWith("/women");
  const menuLinkClass =
    "block whitespace-nowrap px-4 py-2 text-xs font-medium uppercase tracking-wide transition-colors hover:bg-white/10 hover:text-[#2563EB] sm:text-sm";

  const TeamIcon = isWomen ? Venus : Mars;

  return (
    <div className="group relative flex items-center gap-1">
      <div className="relative">
        <Link
          to={isWomen ? "/women" : "/men"}
          className="flex items-center gap-2 font-display text-xl uppercase tracking-tight transition-colors hover:text-[#2563EB] sm:text-2xl"
        >
          <TeamIcon className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
          <span>{isWomen ? t("preview.women") : t("preview.men")}</span>
        </Link>
        <div className="invisible absolute left-0 top-full z-50 min-w-full opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
          <div className="flex flex-col rounded-b-md bg-[#071A3B] pb-2 shadow-lg">
            <Link to="/men" className={menuLinkClass}>
              {t("preview.men")}
            </Link>
            <Link to="/women" className={menuLinkClass}>
              {t("preview.women")}
            </Link>
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-haspopup="menu"
        aria-label={t("nav.switchTeam")}
        className="flex items-center justify-center p-1 transition-colors hover:text-[#2563EB]"
      >
        <ChevronDown className="h-6 w-6 shrink-0" strokeWidth={2.25} aria-hidden="true" />
      </button>
    </div>
  );
}

const NAV_ICON_CLASS = "h-6 w-6 shrink-0 text-[#3988E9]";

export function SiteNav() {
  const { t } = useTranslation();
  const pathname = useLocation({ select: (location) => location.pathname });
  const isWomen = pathname.startsWith("/women");
  const isMenSite = !isWomen;

  return (
    <nav
      className={`sticky top-0 z-50 bg-[#071A3B] text-white ${isMenSite ? "" : "shadow-lg"}`}
      style={isMenSite ? HOME_HERO_BACKGROUND : undefined}
    >
      <div className="flex flex-wrap items-center gap-4 px-4 py-3 sm:px-6 sm:py-4">
        <TeamSwitcher />
        <div className="order-3 w-full xl:order-none xl:w-auto">
          <div className="flex flex-wrap gap-x-3 gap-y-2 text-xs font-medium uppercase tracking-wide opacity-80 sm:gap-4 sm:text-sm">
            <Link
              to={isWomen ? "/women/matches" : "/matches"}
              className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
              activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
            >
              <CalendarDays className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
              {t("nav.matches")}
            </Link>

            <Link
              to={isWomen ? "/women/players" : "/players"}
              className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
              activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
            >
              <Users className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
              {t("nav.players")}
            </Link>

            {isWomen ? (
              <>
                <Link
                  to="/women/coaches"
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                  activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
                >
                  <ClipboardList className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.coaches")}
                </Link>

                <Link
                  to="/women/statistics"
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                  activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
                >
                  <BarChart3 className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.statistics")}
                </Link>

                <Link
                  to="/women/game-highs"
                  search={{ view: "players" }}
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                  activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
                >
                  <Trophy className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.gameRecords")}
                </Link>

                <Link
                  to="/women/total-top"
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                  activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
                >
                  <ListOrdered className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.totalTop")}
                </Link>

                <Link
                  to="/women/trivia"
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                  activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
                >
                  <CircleHelp className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.trivia")}
                </Link>

                <a
                  href={CLUB_STATS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                >
                  <ExternalLink className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.clubStats")}
                </a>
              </>
            ) : (
              <>
                <Link
                  to="/coaches"
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                  activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
                >
                  <ClipboardList className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.coaches")}
                </Link>

                <Link
                  to="/statistics"
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                  activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
                >
                  <BarChart3 className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.statistics")}
                </Link>

                <Link
                  to="/game-highs"
                  search={{ view: "players" }}
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                  activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
                >
                  <Trophy className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.gameRecords")}
                </Link>

                <Link
                  to="/total-top"
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                  activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
                >
                  <ListOrdered className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.totalTop")}
                </Link>


                <Link
                  to="/trivia"
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                  activeProps={{ className: "flex items-center gap-2 text-[#2563EB]" }}
                >
                  <CircleHelp className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.trivia")}
                </Link>

                <a
                  href={CLUB_STATS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 transition-colors hover:text-[#2563EB]"
                >
                  <ExternalLink className={NAV_ICON_CLASS} strokeWidth={2} aria-hidden="true" />
                  {t("nav.clubStats")}
                </a>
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
      className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-2 py-1 ${
        isNav ? "order-2 ml-auto border-white/20 bg-white/5 xl:order-none" : "border-slate-300 bg-white"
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
  const pathname = useLocation({ select: (location) => location.pathname });
  const isMenSite = !pathname.startsWith("/women");
  return (
    <footer
      className={`py-4 text-center text-sm ${isMenSite ? "bg-[#071A3B] text-slate-300" : "border-t border-slate-200 text-slate-500"}`}
      style={isMenSite ? HOME_HERO_BACKGROUND : undefined}
    >
      © Fohow 2026
    </footer>
  );
}

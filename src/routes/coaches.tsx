import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { coachesOptions, type CoachSource } from "@/lib/coaches.queries";
import { Link } from "@tanstack/react-router";
import { Outlet } from "@tanstack/react-router";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";

export const Route = createFileRoute("/coaches")({
    component: () => <CoachesPage />,
});

export function CoachesPage({ source = "men" }: { source?: CoachSource }) {
    const { t } = useTranslation();
    const location = useLocation();

    const basePath = source === "women" ? "/women/coaches" : "/coaches";
    const isListRoute = location.pathname === basePath || location.pathname === `${basePath}/`;

    const { data: coaches } = useSuspenseQuery(coachesOptions(source));

    function SortIcon(field: string) {
        if (sortField !== field) {
            return " ⇅";
        }

        return sortDirection === "asc" ? " ↑" : " ↓";
    }

    const [sortField, setSortField] = useState<
        | "amMatches"
        | "amWinPct"
        | "vmMatches"
        | "vmWinPct"
        | "mamMatches"
        | "mamWinPct"
        | "allMatches"
        | "allWinPct"
    >("amMatches");

    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

    const sortedCoaches = [...coaches].sort((a, b) => {
        const aValue = Number(a[sortField]);
        const bValue = Number(b[sortField]);

        if (sortDirection === "asc") {
            return aValue - bValue;
        }

        return bValue - aValue;
    });

    function handleSort(
        field:
            | "amMatches"
            | "amWinPct"
            | "vmMatches"
            | "vmWinPct"
            | "mamMatches"
            | "mamWinPct"
            | "allMatches"
            | "allWinPct",
    ) {
        if (sortField === field) {
            setSortDirection(sortDirection === "asc" ? "desc" : "asc");
        } else {
            setSortField(field);
            setSortDirection("desc");
        }
    }

    if (!isListRoute) {
        return <Outlet />;
    }

    return (
        <>
            <div className="text-white">
                <main className="mx-auto max-w-7xl px-4 pb-8 pt-4 sm:px-6 sm:pb-10">
                    <div className="overflow-x-auto rounded-xl border border-white/15 bg-white/5">
                        <div className="min-w-[720px]">
                            {/* Group Header */}
                            <div className="border-b border-white/15 bg-white/5">
                                <div className="grid grid-cols-20 gap-1 px-3 pt-3 text-xs font-bold uppercase tracking-widest lg:gap-3 lg:px-6">
                                    <div className="col-span-4" />

                                    <div className="col-span-4 text-center text-white">
                                        {t("common.official")}
                                    </div>

                                    <div className="col-span-4 border-l border-white/15 text-center text-white">
                                        {t("common.competitive")}
                                    </div>

                                    <div className="col-span-4 border-l border-white/15 text-center text-white">
                                        {t("players.nonOfficialMatches")}
                                    </div>

                                    <div className="col-span-4 border-l border-white/15 text-center text-white">
                                        {t("common.allMatches")}
                                    </div>
                                </div>

                                <div className="grid grid-cols-20 gap-1 px-3 py-3 text-[10px] font-bold uppercase tracking-widest text-white/55 lg:gap-3 lg:px-6">
                                    <div className="col-span-4"></div>

                                    <button
                                        onClick={() => handleSort("amMatches")}
                                        className={`col-span-2 text-center uppercase tracking-widest transition-colors hover:text-estonia-blue ${sortField === "amMatches" ? "text-estonia-blue" : ""
                                            }`}
                                    >
                                        {t("common.matches")}
                                        {SortIcon("amMatches")}
                                    </button>

                                    <button
                                        onClick={() => handleSort("amWinPct")}
                                        className={`col-span-2 text-center uppercase tracking-widest transition-colors hover:text-estonia-blue ${sortField === "amWinPct" ? "text-estonia-blue" : ""
                                            }`}
                                    >
                                        {t("common.winPct")}
                                        {SortIcon("amWinPct")}
                                    </button>

                                    <button
                                        onClick={() => handleSort("vmMatches")}
                                        className={`col-span-2 border-l border-white/15 text-center uppercase tracking-widest transition-colors hover:text-estonia-blue ${sortField === "vmMatches" ? "text-estonia-blue" : ""
                                            }`}
                                    >
                                        {t("common.matches")}
                                        {SortIcon("vmMatches")}
                                    </button>

                                    <button
                                        onClick={() => handleSort("vmWinPct")}
                                        className={`col-span-2 text-center uppercase tracking-widest transition-colors hover:text-estonia-blue ${sortField === "vmWinPct" ? "text-estonia-blue" : ""
                                            }`}
                                    >
                                        {t("common.winPct")}
                                        {SortIcon("vmWinPct")}
                                    </button>

                                    <button
                                        onClick={() => handleSort("mamMatches")}
                                        className={`col-span-2 border-l border-white/15 text-center uppercase tracking-widest transition-colors hover:text-estonia-blue ${sortField === "mamMatches" ? "text-estonia-blue" : ""
                                            }`}
                                    >
                                        {t("common.matches")}
                                        {SortIcon("mamMatches")}
                                    </button>

                                    <button
                                        onClick={() => handleSort("mamWinPct")}
                                        className={`col-span-2 text-center uppercase tracking-widest transition-colors hover:text-estonia-blue ${sortField === "mamWinPct" ? "text-estonia-blue" : ""
                                            }`}
                                    >
                                        {t("common.winPct")}
                                        {SortIcon("mamWinPct")}
                                    </button>

                                    <button
                                        onClick={() => handleSort("allMatches")}
                                        className={`col-span-2 border-l border-white/15 text-center uppercase tracking-widest transition-colors hover:text-estonia-blue ${sortField === "allMatches" ? "text-estonia-blue" : ""
                                            }`}
                                    >
                                        {t("common.matches")}
                                        {SortIcon("allMatches")}
                                    </button>

                                    <button
                                        onClick={() => handleSort("allWinPct")}
                                        className={`col-span-2 text-center uppercase tracking-widest transition-colors hover:text-estonia-blue ${sortField === "allWinPct" ? "text-estonia-blue" : ""
                                            }`}
                                    >
                                        {t("common.winPct")}
                                        {SortIcon("allWinPct")}
                                    </button>
                                </div>
                            </div>

                            {/* Coach Rows */}
                            {sortedCoaches.map((coach) => (
                                <div
                                    key={coach.coach_id}
                                    className="grid grid-cols-20 items-center gap-1 border-t border-white/10 px-3 py-0 hover:bg-white/10 lg:gap-3 lg:px-6"
                                >
                                    <div className="col-span-4 flex items-center gap-3">
                                        <CoachAvatar
                                            firstName={coach.first_name}
                                            lastName={coach.last_name}
                                            photoUrl={coach.photo_url}
                                        />

                                        <Link
                                            to={source === "women" ? "/women/coaches/$coachId" : "/coaches/$coachId"}
                                            params={{
                                                coachId: String(coach.coach_id),
                                            }}
                                            className="font-semibold uppercase transition-colors hover:text-estonia-blue"
                                        >
                                            {coach.first_name} {coach.last_name}
                                        </Link>
                                    </div>

                                    <div className="col-span-2 text-center">
                                        <span className="font-semibold text-white">{coach.amMatches}</span>
                                    </div>

                                    <div className="col-span-2 text-center text-white/85">{coach.amWinPct}%</div>

                                    <div className="col-span-2 border-l border-white/15 text-center">
                                        <span className="font-semibold text-white">{coach.vmMatches}</span>
                                    </div>

                                    <div className="col-span-2 text-center text-white/85">{coach.vmWinPct}%</div>

                                    <div className="col-span-2 border-l border-white/15 text-center">
                                        <span className="font-semibold text-white">{coach.mamMatches}</span>
                                    </div>

                                    <div className="col-span-2 text-center text-white/85">{coach.mamWinPct}%</div>

                                    <div className="col-span-2 border-l border-white/15 text-center">
                                        <span className="font-semibold text-white">{coach.allMatches}</span>
                                    </div>

                                    <div className="col-span-2 text-center text-white/85">{coach.allWinPct}%</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </main>
            </div>
            <Outlet />
        </>
    );
}

function CoachAvatar({
    firstName,
    lastName,
    photoUrl,
}: {
    firstName: string;
    lastName: string;
    photoUrl: string | null;
}) {
    if (photoUrl) {
        return (
            <img
                src={photoUrl}
                alt={`${firstName} ${lastName}`}
                className="h-10 w-10 rounded-full object-cover object-[50%_0%]"
            />
        );
    }

    return (
        <div className="grid h-10 w-10 place-items-center rounded-full border border-white/30 bg-white/10 text-sm font-bold text-white">
            {firstName[0]}
            {lastName[0]}
        </div>
    );
}

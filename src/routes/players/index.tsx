import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { playersOptions, type PlayerListItem, type PlayersSource } from "@/lib/players.queries";
import { Link } from "@tanstack/react-router";
import { Outlet } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/players/")({
    component: () => <PlayersPage />,
});

export function PlayersPage({ source = "men" }: { source?: PlayersSource }) {
    const { t } = useTranslation();

    const { data: players } = useSuspenseQuery(playersOptions(source));

    const [search, setSearch] = useState("");

    const [selectedPositions, setSelectedPositions] = useState<string[]>([]);

    function togglePosition(position: string) {
        setSelectedPositions((current) =>
            current.includes(position) ? current.filter((p) => p !== position) : [...current, position],
        );
    }

    function handleSort(
        field:
            | "amAppearances"
            | "amGamesPlayed"
            | "amBench"
            | "vmAppearances"
            | "vmGamesPlayed"
            | "vmBench"
            | "mamAppearances"
            | "mamGamesPlayed"
            | "mamBench"
            | "allAppearances"
            | "allGamesPlayed"
            | "allBench",
    ) {
        if (sortField === field) {
            setSortDirection(sortDirection === "asc" ? "desc" : "asc");
        } else {
            setSortField(field);
            setSortDirection("desc");
        }
    }

    function SortIcon(field: string) {
        if (sortField !== field) {
            return " ⇅";
        }

        return sortDirection === "asc" ? " ↑" : " ↓";
    }

    const [sortField, setSortField] = useState<
        | "amAppearances"
        | "amGamesPlayed"
        | "amBench"
        | "vmAppearances"
        | "vmGamesPlayed"
        | "vmBench"
        | "mamAppearances"
        | "mamGamesPlayed"
        | "mamBench"
        | "allAppearances"
        | "allGamesPlayed"
        | "allBench"
    >("amAppearances");

    const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

    const positionOrder = ["SET", "OPP", "OH", "MB", "LIB"];

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();

        let result = players;

        if (q) {
            result = result.filter((p) =>
                `${p.first_name} ${p.last_name} ${p.previous_last_name ?? ""}`.toLowerCase().includes(q),
            );
        }

        if (selectedPositions.length > 0) {
            result = result.filter((p) => selectedPositions.includes(p.position ?? "Unknown"));
        }

        return result;
    }, [players, search, selectedPositions]);

    const sortedPlayers = [...filtered].sort((a, b) => {
        const aValue = Number(a[sortField]);
        const bValue = Number(b[sortField]);

        return sortDirection === "asc" ? aValue - bValue : bValue - aValue;
    });

    return (
        <div className="text-slate-900">
            <main className="mx-auto max-w-7xl px-4 pb-8 pt-4 sm:px-6 sm:pb-10">
                <section className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t("players.search")}
                        className="h-10 w-full rounded-md border border-white/20 bg-white/10 px-3 text-sm text-white placeholder:text-white/50 outline-none backdrop-blur-sm focus:border-estonia-blue lg:max-w-xs"
                    />

                    <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">
                            {t("players.filterByPosition")}
                        </span>

                        {positionOrder
                            .filter((p) => p !== "Unknown")
                            .map((position) => (
                                <button
                                    key={position}
                                    type="button"
                                    onClick={() => togglePosition(position)}
                                    className={`h-10 rounded-md border px-3 text-xs font-semibold uppercase tracking-[0.14em] transition ${selectedPositions.includes(position)
                                        ? "border-estonia-blue bg-estonia-blue text-white"
                                        : "border-white/20 bg-white/10 text-white/90 hover:bg-white/20"
                                        }`}
                                >
                                    {position}
                                </button>
                            ))}
                    </div>
                </section>

                <div className="mt-6 overflow-x-auto rounded-xl border border-white/15 bg-white/5">
                    <div className="min-w-[1180px]">
                        <div className="sticky top-0 z-20 border-b border-white/15 bg-white/5">
                            <div className="grid grid-cols-16 px-6 pt-3 text-xs font-bold uppercase tracking-widest">
                                <div className="col-span-4" />

                                <div className="col-span-3 text-center text-white">
                                    {t("common.official")}
                                </div>

                                <div className="col-span-3 text-center text-white">
                                    {t("common.competitive")}
                                </div>

                                <div className="col-span-3 text-center text-white">
                                    {t("players.nonOfficialMatches")}
                                </div>

                                <div className="col-span-3 text-center text-white">
                                    {t("common.allMatches")}
                                </div>
                            </div>

                            <div className="grid grid-cols-16 gap-3 px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-white/55">
                                <div className="col-span-4" />

                                <button
                                    onClick={() => handleSort("amAppearances")}
                                    className={`text-center transition-colors hover:text-estonia-blue ${sortField === "amAppearances" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.apps").toUpperCase()}
                                    {SortIcon("amAppearances")}
                                </button>

                                <button
                                    onClick={() => handleSort("amGamesPlayed")}
                                    className={`whitespace-nowrap tracking-normal text-center transition-colors hover:text-estonia-blue ${sortField === "amGamesPlayed" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.gp").toUpperCase()}
                                    {SortIcon("amGamesPlayed")}
                                </button>

                                <button
                                    onClick={() => handleSort("amBench")}
                                    className={`text-center transition-colors hover:text-estonia-blue ${sortField === "amBench" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.sat").toUpperCase()}
                                    {SortIcon("amBench")}
                                </button>

                                <button
                                    onClick={() => handleSort("vmAppearances")}
                                    className={`text-center transition-colors hover:text-estonia-blue ${sortField === "vmAppearances" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.apps").toUpperCase()}
                                    {SortIcon("vmAppearances")}
                                </button>

                                <button
                                    onClick={() => handleSort("vmGamesPlayed")}
                                    className={`whitespace-nowrap tracking-normal text-center transition-colors hover:text-estonia-blue ${sortField === "vmGamesPlayed" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.gp").toUpperCase()}
                                    {SortIcon("vmGamesPlayed")}
                                </button>

                                <button
                                    onClick={() => handleSort("vmBench")}
                                    className={`text-center transition-colors hover:text-estonia-blue ${sortField === "vmBench" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.sat").toUpperCase()}
                                    {SortIcon("vmBench")}
                                </button>

                                <button
                                    onClick={() => handleSort("mamAppearances")}
                                    className={`text-center transition-colors hover:text-estonia-blue ${sortField === "mamAppearances" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.apps").toUpperCase()}
                                    {SortIcon("mamAppearances")}
                                </button>

                                <button
                                    onClick={() => handleSort("mamGamesPlayed")}
                                    className={`whitespace-nowrap tracking-normal text-center transition-colors hover:text-estonia-blue ${sortField === "mamGamesPlayed" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.gp").toUpperCase()}
                                    {SortIcon("mamGamesPlayed")}
                                </button>

                                <button
                                    onClick={() => handleSort("mamBench")}
                                    className={`text-center transition-colors hover:text-estonia-blue ${sortField === "mamBench" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.sat").toUpperCase()}
                                    {SortIcon("mamBench")}
                                </button>

                                <button
                                    onClick={() => handleSort("allAppearances")}
                                    className={`text-center transition-colors hover:text-estonia-blue ${sortField === "allAppearances" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.apps").toUpperCase()}
                                    {SortIcon("allAppearances")}
                                </button>

                                <button
                                    onClick={() => handleSort("allGamesPlayed")}
                                    className={`whitespace-nowrap tracking-normal text-center transition-colors hover:text-estonia-blue ${sortField === "allGamesPlayed" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.gp").toUpperCase()}
                                    {SortIcon("allGamesPlayed")}
                                </button>

                                <button
                                    onClick={() => handleSort("allBench")}
                                    className={`text-center transition-colors hover:text-estonia-blue ${sortField === "allBench" ? "text-estonia-blue" : ""
                                        }`}
                                >
                                    {t("players.sat").toUpperCase()}
                                    {SortIcon("allBench")}
                                </button>
                            </div>
                        </div>

                        {filtered.length === 0 ? (
                            <div className="p-12 text-center">
                                <p className="font-display text-xl uppercase italic text-white/50">
                                    {t("players.noPlayersFound")}
                                </p>
                            </div>
                        ) : (
                            sortedPlayers.map((player) => (
                                <PlayerRow key={player.player_id} player={player} source={source} />
                            ))
                        )}
                    </div>
                </div>
            </main>
            <Outlet />
        </div>
    );
}

function PlayerRow({ player, source }: { player: PlayerListItem; source: PlayersSource }) {
    const fullName = `${player.first_name} ${player.last_name}`;
    const nameClassName = "font-semibold uppercase text-white hover:text-estonia-blue";

    return (
        <div className="grid grid-cols-16 items-center gap-3 border-t border-white/10 px-6 py-4 transition-colors hover:bg-white/10">
            <div className="col-span-4 flex items-center border-r border-white/15 pr-3 text-white">
                <div className="min-w-0 flex-1">
                    {source === "men" ? (
                        <Link
                            to="/players/$playerId"
                            params={{
                                playerId: String(player.player_id),
                            }}
                            className={nameClassName}
                        >
                            {fullName}
                        </Link>
                    ) : (
                        <Link
                            to="/women/players/$playerId"
                            params={{
                                playerId: String(player.player_id),
                            }}
                            className={nameClassName}
                        >
                            {fullName}
                        </Link>
                    )}
                    {player.previous_last_name ? (
                        <span className="ml-1 font-normal uppercase text-white/55">
                            ({player.previous_last_name})
                        </span>
                    ) : null}
                </div>

                <div className="w-20 shrink-0 text-center text-xs uppercase tracking-wider text-white/55">
                    {player.position ?? "—"}
                </div>
            </div>

            <div className="text-center font-semibold text-white">{player.amAppearances}</div>

            <div className="text-center text-white/85">{player.amGamesPlayed}</div>

            <div className="border-r border-white/15 text-center text-white/85">{player.amBench}</div>

            <div className="text-center font-semibold text-white">{player.vmAppearances}</div>

            <div className="text-center text-white/85">{player.vmGamesPlayed}</div>

            <div className="border-r border-white/15 text-center text-white/85">{player.vmBench}</div>

            <div className="text-center font-semibold text-white">{player.mamAppearances}</div>

            <div className="text-center text-white/85">{player.mamGamesPlayed}</div>

            <div className="border-r border-white/15 text-center text-white/85">{player.mamBench}</div>

            <div className="text-center font-semibold text-white">{player.allAppearances}</div>

            <div className="text-center text-white/85">{player.allGamesPlayed}</div>

            <div className="text-center text-white/85">{player.allBench}</div>
        </div>
    );
}

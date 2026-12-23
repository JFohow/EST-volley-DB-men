import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export default function MultiSelect<T extends { value: string; label: string }>({
    options,
    value,
    onChange,
    placeholder,
    maxDisplay = 3,
    className = "",
    maxHeight = 200,
    searchable = true,
    align = "left",
}: {
    options: T[];
    value: string[];
    onChange: (vals: string[]) => void;
    placeholder?: string;
    maxDisplay?: number;
    className?: string;
    maxHeight?: number;
    searchable?: boolean;
    align?: "left" | "center";
}) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [filter, setFilter] = useState("");
    const rootRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        function onDoc(e: MouseEvent) {
            if (!rootRef.current) return;
            if (!rootRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", onDoc);
        return () => document.removeEventListener("mousedown", onDoc);
    }, []);

    const toggleValue = (v: string) => {
        if (value.includes(v)) {
            onChange(value.filter((x) => x !== v));
        } else {
            onChange([...value.filter((x) => x !== "all"), v]);
        }
    };

    const clear = () => onChange([]);

    const filtered = options.filter((o) => o.label.toLowerCase().includes(filter.toLowerCase()));

    return (
        <div ref={rootRef} className={`relative ${className}`}>
            <button
                type="button"
                onClick={() => setOpen((s) => !s)}
                className={`h-10 w-full rounded-md border border-white/20 bg-white/10 px-3 text-sm backdrop-blur-sm transition hover:border-white/30 hover:bg-white/20 ${align === "center" ? "relative text-center" : "text-left"}`}
            >
                <div className={`flex items-center gap-2 ${align === "center" ? "justify-center" : ""}`}>
                    <div className={`${align === "center" ? "text-center" : "flex-1"} truncate text-white`}>

                        {value.length === 0 || (value.length === 1 && value[0] === "all") ? (
                            <span className="text-white/70">{placeholder ?? "Select..."}</span>
                        ) : (
                            <span className="inline-flex items-center gap-2">
                                {options
                                    .filter((o) => value.includes(o.value))
                                    .slice(0, maxDisplay)
                                    .map((o) => (
                                        <span
                                            key={o.value}
                                            className="inline-block rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white"
                                        >
                                            {o.label}
                                        </span>
                                    ))}
                                {value.length > maxDisplay && (
                                    <span className="text-[11px] text-white/70">+{value.length - maxDisplay}</span>
                                )}
                            </span>
                        )}
                    </div>
                    <div className={`text-white/60 text-xs ${align === "center" ? "absolute right-3 top-1/2 -translate-y-1/2" : ""}`}>▾</div>                </div>
            </button>

            {open && (
                <div className="absolute left-0 right-0 z-50 mt-2 rounded-md border border-white/20 bg-[#071A3B] text-white shadow-lg">
                    <div className="p-2">
                        {searchable && (
                            <input
                                autoFocus
                                value={filter}
                                onChange={(e) => setFilter(e.target.value)}
                                placeholder="Search"
                                className="w-full rounded-md border border-white/20 bg-white/10 px-2 py-1 text-sm text-white outline-none placeholder:text-white/50"
                            />
                        )}

                        <div className="mt-2 max-h-48 overflow-auto">
                            <div className="p-1">
                                <button
                                    type="button"
                                    onClick={() => onChange(["all"])}
                                    className="w-full rounded-md border border-estonia-blue/50 bg-estonia-blue/20 px-2 py-1.5 text-left text-[12px] font-semibold uppercase tracking-wide text-white hover:bg-estonia-blue/40"
                                >
                                    {t("common.selectAll")}                                </button>
                            </div>

                            {filtered.map((o) => (
                                <label
                                    key={o.value}
                                    className="flex w-full cursor-pointer items-center gap-2 px-2 py-1 hover:bg-white/10"
                                >
                                    <input
                                        type="checkbox"
                                        checked={value.includes(o.value)}
                                        onChange={() => toggleValue(o.value)}
                                        className="h-4 w-4"
                                    />
                                    <span className="text-sm text-white/85">{o.label}</span>
                                </label>
                            ))}

                            {filtered.length === 0 && (
                                <div className="p-2 text-sm text-white/50">No options</div>
                            )}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setFilter("");
                                    clear();
                                }}
                                className="rounded-md border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-rose-200 transition hover:bg-rose-500/25"
                            >
                                {t("common.clear")}
                            </button>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="rounded-md border border-estonia-blue bg-estonia-blue px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-white transition hover:opacity-90"
                            >
                                {t("common.done")}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

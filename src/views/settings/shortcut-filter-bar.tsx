import { Search, X } from "./icons";
import { useT } from "@/lib/i18n";
import type { HotkeyDef, HotkeyScope } from "@/lib/hotkeys";

export type ShortcutScopeFilter = "All" | HotkeyScope;

export const SHORTCUT_SCOPE_FILTERS: readonly ShortcutScopeFilter[] = [
  "All",
  "Global",
  "Player",
  "Word lookup",
  "Manga",
];

export function matchesShortcutFilter(params: {
  def: Pick<HotkeyDef, "label" | "description" | "group" | "scope" | "shownIn">;
  translatedTexts: readonly string[];
  formattedBindings: readonly string[];
  query: string;
  scope: ShortcutScopeFilter;
}): boolean {
  const { def, translatedTexts, formattedBindings, query, scope } = params;
  const displayScope = def.shownIn ?? def.scope;
  if (scope !== "All" && displayScope !== scope) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    def.label,
    def.description,
    def.group ?? "",
    displayScope,
    ...translatedTexts,
    ...formattedBindings,
  ]
    .join(" ")
    .toLowerCase();
  return q
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

export function ShortcutFilterBar({
  query,
  onQueryChange,
  scope,
  onScopeChange,
  placeholder,
  scopeCounts,
}: {
  query: string;
  onQueryChange: (next: string) => void;
  scope: ShortcutScopeFilter;
  onScopeChange: (next: ShortcutScopeFilter) => void;
  placeholder: string;
  scopeCounts?: Partial<Record<ShortcutScopeFilter, number>>;
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-3 rounded-[12px] border border-edge-soft bg-surface/60 p-4">
      <div className="relative flex items-center">
        <Search
          size={17}
          strokeWidth={2}
          className="pointer-events-none absolute start-3.5 text-ink-subtle"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && query) {
              e.preventDefault();
              e.stopPropagation();
              onQueryChange("");
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-11 w-full rounded-[8px] border border-edge-soft bg-elevated pe-10 ps-10 text-[15px] text-ink placeholder:text-ink-subtle outline-none transition-colors focus:border-accent"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label={t("Clear search")}
            className="absolute end-2 flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-subtle transition-colors hover:bg-raised hover:text-ink"
          >
            <X size={15} strokeWidth={2.4} />
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("Filter by scope")}>
        {SHORTCUT_SCOPE_FILTERS.map((s) => {
          const active = scope === s;
          const count = scopeCounts?.[s];
          return (
            <button
              key={s}
              type="button"
              aria-pressed={active}
              onClick={() => onScopeChange(s)}
              className={`flex h-8 items-center gap-1.5 rounded-[7px] px-3 text-[13.5px] font-semibold transition-colors ${
                active
                  ? "bg-accent-soft text-accent"
                  : "bg-elevated text-ink-muted hover:bg-raised hover:text-ink"
              }`}
            >
              <span>{t(s)}</span>
              {typeof count === "number" && (
                <span className="text-[12px] tabular-nums opacity-75">{count}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

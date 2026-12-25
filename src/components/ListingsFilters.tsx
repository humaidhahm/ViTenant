"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, ChevronDown, X } from "lucide-react";

interface SearchParams {
  q?: string;
  sort?: string;
  ac?: string;
  gender?: string;
  beds?: string;
  nri?: string;
  year?: string;
  kind?: string;
  [key: string]: string | undefined;
}

interface FilterGroup {
  key: string;
  label: string;
  options: { value: string; label: string; activeClass?: string }[];
}

const FILTER_GROUPS: FilterGroup[] = [
  {
    key: "ac",
    label: "Type",
    options: [
      { value: "ac", label: "AC" },
      { value: "nonac", label: "Non-AC" },
    ],
  },
  {
    key: "gender",
    label: "Hostel",
    options: [
      { value: "ladies", label: "Ladies", activeClass: "bg-pink-600 text-white" },
      { value: "mens", label: "Men's", activeClass: "bg-blue-600 text-white" },
    ],
  },
  {
    key: "beds",
    label: "Beds Free",
    options: [
      { value: "1", label: "1+" },
      { value: "2", label: "2+" },
      { value: "3", label: "3+" },
    ],
  },
  {
    key: "kind",
    label: "Intent",
    options: [
      { value: "lfrm", label: "Needs Roommate", activeClass: "bg-teal-600 text-white" },
      { value: "lfr", label: "Needs Room", activeClass: "bg-orange-600 text-white" },
    ],
  },
  {
    key: "nri",
    label: "Category",
    options: [{ value: "nri", label: "NRI Only", activeClass: "bg-amber-600 text-white" }],
  },
  {
    key: "year",
    label: "Year",
    options: [
      { value: "1", label: "1st" },
      { value: "2", label: "2nd" },
      { value: "3", label: "3rd" },
      { value: "4", label: "4th" },
    ],
  },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "beds", label: "Most Beds Free" },
];

function useFilterActions(sp: SearchParams, basePath: string) {
  const router = useRouter();
  const currentSort = sp.sort === "beds" ? "beds" : "newest";

  const activeFilters = FILTER_GROUPS.flatMap((group) => {
    const val = sp[group.key];
    if (!val) return [];
    const opt = group.options.find((o) => o.value === val);
    if (!opt) return [];
    return [{ key: group.key, label: opt.label }];
  });

  function pushParams(updates: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      if (v) params.set(k, v);
    }
    for (const [k, v] of Object.entries(updates)) {
      if (!v) params.delete(k);
      else params.set(k, v);
    }
    const qs = params.toString();
    router.push(`${basePath}${qs ? `?${qs}` : ""}`);
  }

  function toggleFilter(key: string, value: string) {
    pushParams({ [key]: sp[key] === value ? undefined : value });
  }

  function clearAll() {
    const cleared: Record<string, string | undefined> = { sort: undefined };
    for (const g of FILTER_GROUPS) cleared[g.key] = undefined;
    pushParams(cleared);
  }

  return { currentSort, activeFilters, pushParams, toggleFilter, clearAll };
}

function FilterPanelBody({
  sp,
  currentSort,
  activeCount,
  pushParams,
  toggleFilter,
  clearAll,
  compact = false,
}: {
  sp: SearchParams;
  currentSort: string;
  activeCount: number;
  pushParams: (u: Record<string, string | undefined>) => void;
  toggleFilter: (key: string, val: string) => void;
  clearAll: () => void;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Filters
        </span>
        {(activeCount > 0 || currentSort !== "newest") && (
          <button
            type="button"
            onClick={clearAll}
            className="text-xs text-blue-400 hover:text-blue-300 font-medium"
          >
            Clear all
          </button>
        )}
      </div>

      <div>
        <p className="text-[11px] font-medium text-slate-500 mb-0.5">Sort</p>
        <div className="flex flex-wrap gap-1">
          {SORT_OPTIONS.map((opt) => {
            const isActive = currentSort === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => pushParams({ sort: opt.value === "newest" ? undefined : opt.value })}
                className={`text-xs px-2.5 ${compact ? "py-0.5" : "py-1"} rounded-lg font-medium transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800/80 hover:bg-slate-700/80 text-slate-300"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {FILTER_GROUPS.map((group) => (
        <div key={group.key}>
          <p className="text-[11px] font-medium text-slate-500 mb-0.5">{group.label}</p>
          <div className="flex flex-wrap gap-1">
            {group.options.map((opt) => {
              const isActive = sp[group.key] === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => toggleFilter(group.key, opt.value)}
                  className={`text-xs px-2.5 ${compact ? "py-0.5" : "py-1"} rounded-lg font-medium transition-colors ${
                    isActive
                      ? opt.activeClass ?? "bg-blue-600 text-white"
                      : "bg-slate-800/80 hover:bg-slate-700/80 text-slate-300"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Permanent right-hand filter sidebar shown on desktop (lg+). */
export function ListingsFiltersSidebar({
  sp,
  basePath = "/listings",
}: {
  sp: SearchParams;
  basePath?: string;
}) {
  const { currentSort, activeFilters, pushParams, toggleFilter, clearAll } =
    useFilterActions(sp, basePath);

  return (
    <aside className="hidden lg:block w-[256px] shrink-0 lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-2xl bg-[#060a18] border border-transparent p-3.5">
        <FilterPanelBody
          sp={sp}
          currentSort={currentSort}
          activeCount={activeFilters.length}
          pushParams={pushParams}
          toggleFilter={toggleFilter}
          clearAll={clearAll}
          compact
        />
      </div>
    </aside>
  );
}

/** Collapsible filter dropdown shown on mobile/tablet (< lg). */
export function ListingsFiltersMobile({
  sp,
  basePath = "/listings",
}: {
  sp: SearchParams;
  basePath?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { currentSort, activeFilters, pushParams, toggleFilter, clearAll } =
    useFilterActions(sp, basePath);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="lg:hidden relative mb-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`inline-flex items-center gap-2 text-xs font-medium px-3.5 py-2 rounded-xl border border-transparent transition-colors ${
            open || activeFilters.length > 0
              ? "bg-blue-600/20 text-blue-300"
              : "bg-slate-900/80 text-slate-200"
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filters &amp; Sort</span>
          {activeFilters.length > 0 && (
            <span className="bg-blue-600 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 leading-none">
              {activeFilters.length}
            </span>
          )}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>

        {activeFilters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => pushParams({ [f.key]: undefined })}
            className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-800/90 text-slate-300"
          >
            {f.label}
            <X className="w-3 h-3 text-slate-400" />
          </button>
        ))}
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-2 rounded-2xl bg-slate-900/95 backdrop-blur-xl shadow-2xl border border-transparent p-4 z-30">
          <FilterPanelBody
            sp={sp}
            currentSort={currentSort}
            activeCount={activeFilters.length}
            pushParams={pushParams}
            toggleFilter={toggleFilter}
            clearAll={() => {
              clearAll();
              setOpen(false);
            }}
          />
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Filter, LayoutGrid, List, Plus, RotateCcw, Search, X } from "lucide-react";

/**
 * Search input subcomponent with clear button.
 */
function ToolbarSearchInput({ value, onChange, placeholder = "Search..." }) {
  return (
    <div className="relative w-full md:max-w-xs lg:max-w-md flex-1">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--brand-muted)]"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-[42px] w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/60 pl-10 pr-9 text-sm font-medium text-[var(--brand-text)] placeholder:text-[var(--brand-muted)] outline-none transition-all duration-200 focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-2 focus:ring-[var(--brand-primary)]/15"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-[var(--brand-muted)] transition-colors hover:bg-[var(--brand-border)]/40 hover:text-[var(--brand-text)]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

/**
 * Filter trigger button and anchored dropdown panel.
 */
function FilterDropdown({
  filterGroups = [],
  filters = {},
  onFilterChange,
  onClearFilters,
  renderFilterPanel,
  filterLabel = "Filter",
  activeCount = 0,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const hasFilters = activeCount > 0;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`inline-flex h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3 lg:px-3.5 text-xs sm:text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
          isOpen || hasFilters
            ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10 text-[var(--brand-primary-dark)] shadow-sm"
            : "border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)] hover:border-[var(--brand-primary)]/50 hover:bg-[var(--brand-background)]"
        }`}
      >
        <Filter className="h-4 w-4 shrink-0" />
        <span>{filterLabel}</span>
        {hasFilters && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--brand-primary-dark)] px-1.5 text-[10px] font-bold text-[var(--brand-surface)]">
            {activeCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Filter options"
          className="absolute left-0 sm:left-auto sm:right-0 top-full z-50 mt-2 w-72 sm:w-80 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 shadow-[0_16px_40px_rgba(var(--brand-text-rgb),0.14)]"
        >
          <div className="mb-3 flex items-center justify-between border-b border-[var(--brand-border)]/70 pb-2.5">
            <span className="text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--brand-text)]">
              Filters
            </span>
            <div className="flex items-center gap-2">
              {hasFilters && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[var(--brand-primary)] transition-colors hover:bg-[var(--brand-primary)]/10"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1 text-[var(--brand-muted)] transition-colors hover:bg-[var(--brand-background)] hover:text-[var(--brand-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {typeof renderFilterPanel === "function" ? (
            renderFilterPanel({
              filters,
              onChange: onFilterChange,
              onClear: onClearFilters,
              close: () => setIsOpen(false),
            })
          ) : filterGroups.length > 0 ? (
            <div className="space-y-4">
              {filterGroups.map((group) => {
                const currentValue = filters[group.key] ?? "all";
                return (
                  <div key={group.key} className="space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">
                      {group.label}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {group.options.map((option) => {
                        const isSelected = currentValue === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => onFilterChange(group.key, option.value)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                              isSelected
                                ? "border-[var(--brand-primary-dark)] bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm"
                                : "border-[var(--brand-border)] bg-[var(--brand-background)]/60 text-[var(--brand-text)] hover:border-[var(--brand-primary)]/50 hover:bg-[var(--brand-surface)]"
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3 shrink-0" />}
                            <span>{option.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-2 text-xs font-medium text-[var(--brand-muted)]">
              No filter options configured.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Segmented Card / Table view mode switcher.
 */
function ViewModeToggle({ viewMode, onChange }) {
  return (
    <div
      role="group"
      aria-label="View mode"
      className="inline-flex h-[42px] items-center gap-1 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)] p-1"
    >
      <button
        type="button"
        onClick={() => onChange("card")}
        aria-pressed={viewMode === "card"}
        aria-label="Card view"
        title="Card view"
        className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 lg:px-3 text-xs font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
          viewMode === "card"
            ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm"
            : "text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)]"
        }`}
      >
        <LayoutGrid className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline">Card</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("table")}
        aria-pressed={viewMode === "table"}
        aria-label="Table view"
        title="Table view"
        className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 lg:px-3 text-xs font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] ${
          viewMode === "table"
            ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm"
            : "text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)]"
        }`}
      >
        <List className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline">Table</span>
      </button>
    </div>
  );
}

/**
 * Reusable, responsive single-row admin management toolbar.
 * Supports controlled or uncontrolled search, filter, and view mode states.
 */
export default function ManagementToolbar({
  searchQuery,
  defaultSearchQuery = "",
  onSearchChange,
  searchPlaceholder = "Search...",
  filters,
  defaultFilters = {},
  filterGroups = [],
  onFilterChange,
  onClearFilters,
  renderFilterPanel,
  filterLabel = "Filter",
  activeFilterCount,
  viewMode,
  defaultViewMode = "table",
  onViewModeChange,
  onAddNew,
  addNewLabel = "Add New",
  showFilter = true,
  showViewToggle = true,
  showAddNew = true,
  className = "",
}) {
  const [internalSearch, setInternalSearch] = useState(defaultSearchQuery);
  const [internalFilters, setInternalFilters] = useState(defaultFilters);
  const [internalViewMode, setInternalViewMode] = useState(defaultViewMode);

  const isSearchControlled = searchQuery !== undefined;
  const isFiltersControlled = filters !== undefined;
  const isViewModeControlled = viewMode !== undefined;

  const currentSearch = isSearchControlled ? searchQuery : internalSearch;
  const currentFilters = isFiltersControlled ? filters : internalFilters;
  const currentViewMode = isViewModeControlled ? viewMode : internalViewMode;

  const handleSearchChange = (nextValue) => {
    if (!isSearchControlled) {
      setInternalSearch(nextValue);
    }
    onSearchChange?.(nextValue);
  };

  const handleFilterChange = (key, value) => {
    const nextFilters = { ...currentFilters, [key]: value };
    if (!isFiltersControlled) {
      setInternalFilters(nextFilters);
    }
    onFilterChange?.(nextFilters, key, value);
  };

  const handleClearFilters = () => {
    const resetFilters = Object.keys(currentFilters).reduce((acc, key) => {
      acc[key] = defaultFilters[key] ?? "all";
      return acc;
    }, {});
    if (!isFiltersControlled) {
      setInternalFilters(resetFilters);
    }
    if (onClearFilters) {
      onClearFilters(resetFilters);
    } else {
      onFilterChange?.(resetFilters, null, null);
    }
  };

  const handleViewModeChange = (nextMode) => {
    if (!isViewModeControlled) {
      setInternalViewMode(nextMode);
    }
    onViewModeChange?.(nextMode);
  };

  const computedActiveFilterCount = useMemo(() => {
    if (typeof activeFilterCount === "number") return activeFilterCount;
    return Object.values(currentFilters).filter(
      (value) => value !== undefined && value !== null && value !== "" && value !== "all"
    ).length;
  }, [activeFilterCount, currentFilters]);

  return (
    <div
      className={`w-full rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-3 shadow-sm ${className}`}
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-2.5 lg:gap-4">
        <ToolbarSearchInput
          value={currentSearch}
          onChange={handleSearchChange}
          placeholder={searchPlaceholder}
        />

        <div className="flex w-full flex-wrap items-center justify-between gap-2 md:w-auto md:flex-nowrap md:justify-end lg:gap-2.5">
          <div className="flex items-center gap-2">
            {showFilter && (
              <FilterDropdown
                filterGroups={filterGroups}
                filters={currentFilters}
                onFilterChange={handleFilterChange}
                onClearFilters={handleClearFilters}
                renderFilterPanel={renderFilterPanel}
                filterLabel={filterLabel}
                activeCount={computedActiveFilterCount}
              />
            )}

            {showViewToggle && (
              <ViewModeToggle
                viewMode={currentViewMode}
                onChange={handleViewModeChange}
              />
            )}
          </div>

          {showAddNew && (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-3.5 lg:px-4 text-xs sm:text-sm font-bold text-[var(--brand-surface)] shadow-sm transition-all duration-200 hover:brightness-110 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-1"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>{addNewLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from "react";

const DEFAULT_VISIBLE_RESULTS = 8;

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function getOptionClass(isSelected) {
  return [
    "w-full rounded-[18px] border px-4 py-3 text-left transition",
    "hover:border-sky-200 hover:shadow-[0_10px_24px_rgba(20,33,43,0.05)]",
    isSelected ? "border-sky-300 bg-sky-50 shadow-[0_12px_26px_rgba(0,174,239,0.10)]" : "border-slate-200 bg-white"
  ].join(" ");
}

export function ProductionNumberPicker({
  productionNumbers = [],
  selectedProductionNumberId = "",
  onSelect,
  allowNone = false,
  noneLabel = "No Production Number",
  noneDescription = "Continue without selecting one",
  itemActionLabel = "Use this Production Number",
  noneActionLabel = "Continue without a Production Number",
  selectedLabel = "Selected",
  clearSelectedLabel = "Tap again to unselect",
  canClearSelection = false,
  markNoneSelected = true,
  searchLabel = "Find Production Number",
  placeholder = "Search number or description",
  emptyMessage = "No Production Numbers available.",
  noResultsMessage = "No matching Production Numbers.",
  maxVisible = DEFAULT_VISIBLE_RESULTS
}) {
  const [query, setQuery] = useState("");
  const normalizedQuery = normalize(query);

  const filteredProductionNumbers = useMemo(() => {
    if (!normalizedQuery) {
      return productionNumbers;
    }

    return productionNumbers.filter((item) => {
      const searchableText = normalize(`${item.production_number} ${item.description}`);
      return searchableText.includes(normalizedQuery);
    });
  }, [normalizedQuery, productionNumbers]);

  const visibleProductionNumbers = normalizedQuery
    ? filteredProductionNumbers
    : filteredProductionNumbers.slice(0, maxVisible);
  const hiddenCount = filteredProductionNumbers.length - visibleProductionNumbers.length;
  const hasProductionNumbers = productionNumbers.length > 0;
  const isNoneSelected = markNoneSelected && !selectedProductionNumberId;

  return (
    <div className="flex flex-col gap-3">
      {hasProductionNumbers && (
        <label className="field">
          <span>{searchLabel}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
          />
        </label>
      )}

      {hasProductionNumbers && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <span>
            {filteredProductionNumbers.length} {filteredProductionNumbers.length === 1 ? "match" : "matches"}
          </span>
          {!normalizedQuery && hiddenCount > 0 && <span>{visibleProductionNumbers.length} shown</span>}
        </div>
      )}

      <div className="flex flex-col gap-2">
        {allowNone && (
          <button
            type="button"
            className={getOptionClass(isNoneSelected)}
            onClick={() => onSelect(null)}
          >
            <strong className="block text-slate-900">{noneLabel}</strong>
            <span className="mt-1 block text-sm text-slate-600">{noneDescription}</span>
            <small className="mt-2 block text-sm font-bold text-sky-700">
              {isNoneSelected ? selectedLabel : noneActionLabel}
            </small>
          </button>
        )}

        {visibleProductionNumbers.map((item) => {
          const isSelected = item.id === selectedProductionNumberId;

          return (
            <button
              key={item.id}
              type="button"
              className={getOptionClass(isSelected)}
              onClick={() => onSelect(isSelected && canClearSelection ? null : item)}
            >
              <strong className="block text-slate-900">{item.production_number}</strong>
              <span className="mt-1 block text-sm text-slate-600">{item.description || "No description"}</span>
              <small className="mt-2 block text-sm font-bold text-sky-700">
                {isSelected ? clearSelectedLabel : itemActionLabel}
              </small>
            </button>
          );
        })}

        {hasProductionNumbers && filteredProductionNumbers.length === 0 && (
          <p className="muted">{noResultsMessage}</p>
        )}
        {!hasProductionNumbers && <p className="muted">{emptyMessage}</p>}
      </div>
    </div>
  );
}

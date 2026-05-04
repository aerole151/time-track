import { useMemo, useState, useId } from "react";
import { Button } from "./Button";

const PN_SEARCH_IDLE_CAP = 14;

function norm(s) {
  return String(s || "").trim().toLowerCase();
}

export function ProductionNumberSearchAdd({
  productionNumbers = [],
  selectedProductionNumberId = "",
  onSelect,
  onAdd,
  addPending = false,
  allowNone = false,
  canClearSelection = false,
  noneLabel = "No production number",
  noneDescription = "Skip this if your work is not tied to a specific number",
  itemActionLabel = "Use this number",
  noneActionLabel = "Continue without a number",
  selectedLabel = "Selected",
  clearSelectedLabel = "Tap again to clear",
  introLine = "Type the production number you were given. Matches appear as you type. If yours is not listed, you can add it.",
  emptyListHint = "Nothing saved for this order yet — type your number and tap Add if it is new."
}) {
  const [query, setQuery] = useState("");
  const inputId = useId();
  const hintId = useId();

  const trimmed = query.trim();
  const nq = norm(trimmed);

  const sortedNumbers = useMemo(
    () =>
      [...productionNumbers].sort((a, b) =>
        String(a.production_number).localeCompare(String(b.production_number), undefined, { numeric: true })
      ),
    [productionNumbers]
  );

  const exactMatch = useMemo(() => {
    if (!nq) {
      return null;
    }
    return productionNumbers.find((p) => norm(p.production_number) === nq) ?? null;
  }, [nq, productionNumbers]);

  const filtered = useMemo(() => {
    if (!nq) {
      return sortedNumbers.slice(0, PN_SEARCH_IDLE_CAP);
    }
    return sortedNumbers.filter((item) => {
      const blob = norm(`${item.production_number} ${item.description ?? ""}`);
      return blob.includes(nq);
    });
  }, [nq, sortedNumbers]);

  const listWithoutExact = useMemo(() => {
    if (!exactMatch) {
      return filtered;
    }
    return filtered.filter((p) => p.id !== exactMatch.id);
  }, [exactMatch, filtered]);

  const showAddNew = Boolean(nq && !exactMatch);
  const isNoneSelected = allowNone && !selectedProductionNumberId;
  const matchCount = filtered.length;

  const statusHint = useMemo(() => {
    if (nq) {
      if (matchCount === 0) {
        return "No matches — you can add this as a new number below.";
      }
      return `${matchCount} ${matchCount === 1 ? "match" : "matches"} — tap one to select it.`;
    }
    if (productionNumbers.length === 0) {
      return emptyListHint;
    }
    if (productionNumbers.length <= PN_SEARCH_IDLE_CAP) {
      return `All ${productionNumbers.length} on this order — type to filter the list.`;
    }
    return `Showing the first ${PN_SEARCH_IDLE_CAP} of ${productionNumbers.length} — type your number to search them all.`;
  }, [nq, matchCount, productionNumbers.length, emptyListHint]);

  async function handleAddNew() {
    if (!showAddNew || !trimmed || addPending) {
      return;
    }
    await onAdd(trimmed);
    setQuery("");
  }

  function handlePick(item) {
    if (!item) {
      return;
    }
    const isSelected = item.id === selectedProductionNumberId;
    if (isSelected && canClearSelection) {
      onSelect(null);
    } else {
      onSelect(item);
    }
  }

  return (
    <div className="pn-search">
      <p className="pn-search__intro">{introLine}</p>

      <form
        className="pn-search__form"
        onSubmit={(event) => {
          event.preventDefault();
          if (exactMatch) {
            handlePick(exactMatch);
            return;
          }
          if (showAddNew) {
            void handleAddNew();
          }
        }}
      >
        <label className="pn-search__label" htmlFor={inputId}>
          Search or type your production number
        </label>
        <input
          id={inputId}
          className="pn-search__input"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={query}
          disabled={addPending}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Start typing…"
          aria-describedby={hintId}
        />
      </form>
      <p id={hintId} className="pn-search__hint" aria-live="polite">
        {statusHint}
      </p>

      {exactMatch && (
        <div className="pn-search__exact">
          <p className="pn-search__exact-label">Exact match</p>
          <button
            type="button"
            className={`pn-search__exact-btn${exactMatch.id === selectedProductionNumberId ? " pn-search__exact-btn--active" : ""}`}
            onClick={() => handlePick(exactMatch)}
          >
            <span className="pn-search__exact-num">{exactMatch.production_number}</span>
            <span className="pn-search__exact-cta">
              {exactMatch.id === selectedProductionNumberId ? selectedLabel : itemActionLabel}
            </span>
          </button>
        </div>
      )}

      {listWithoutExact.length > 0 && (
        <div className="pn-search__section">
          <p className="pn-search__section-title">{nq ? "Other matches" : "All numbers for this order"}</p>
          <ul className="pn-search__list" role="list">
            {listWithoutExact.map((item) => {
              const isSelected = item.id === selectedProductionNumberId;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`pn-search__opt${isSelected ? " pn-search__opt--selected" : ""}`}
                    onClick={() => handlePick(item)}
                  >
                    <span className="pn-search__opt-num">{item.production_number}</span>
                    {item.description ? (
                      <span className="pn-search__opt-desc">{item.description}</span>
                    ) : null}
                    <span className="pn-search__opt-cta">
                      {isSelected ? (canClearSelection ? clearSelectedLabel : selectedLabel) : itemActionLabel}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {showAddNew && (
        <div className="pn-search__add-panel">
          <p className="pn-search__add-title">New number</p>
          <p className="pn-search__add-copy">
            <strong className="pn-search__add-emphasis">{trimmed}</strong>
            <span> is not on the list yet. Add it to this sales order for your department.</span>
          </p>
          <Button
            type="button"
            block
            disabled={addPending}
            onClick={() => void handleAddNew()}
          >
            {addPending ? "Saving…" : `Add “${trimmed}”`}
          </Button>
        </div>
      )}

      {allowNone && (
        <button
          type="button"
          className={`pn-search__none${isNoneSelected ? " pn-search__none--active" : ""}`}
          onClick={() => onSelect(null)}
        >
          <span className="pn-search__none-title">{noneLabel}</span>
          <span className="pn-search__none-desc">{noneDescription}</span>
          <span className="pn-search__none-cta">{isNoneSelected ? selectedLabel : noneActionLabel}</span>
        </button>
      )}
    </div>
  );
}

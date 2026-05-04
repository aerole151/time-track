import { useState } from "react";
import { Button } from "./Button";

const MIN_NOTE_CHARS = 15;

export function NoProductionNumberTracePanel({
  note,
  onNoteChange,
  confirmed,
  onConfirm,
  onClear,
  disabled = false,
  variant = "entry"
}) {
  const [open, setOpen] = useState(false);
  const ready = note.trim().length >= MIN_NOTE_CHARS;
  const remaining = Math.max(0, MIN_NOTE_CHARS - note.trim().length);

  function handleToggle() {
    if (disabled) {
      return;
    }
    setOpen((o) => !o);
  }

  function handleConfirm() {
    if (!ready || disabled) {
      return;
    }
    onConfirm();
  }

  return (
    <div className="pn-trace">
      <button
        type="button"
        className="pn-trace__toggle"
        onClick={handleToggle}
        disabled={disabled}
        aria-expanded={open}
      >
        <span className="pn-trace__toggle-icon" aria-hidden>
          {open ? "▼" : "▶"}
        </span>
        <span className="pn-trace__toggle-text">Add No Production Number</span>
      </button>

      {open && (
        <div className="pn-trace__panel">
          <p className="pn-trace__lede">
            Use this when work started before a production number exists. Describe what you are building, materials, or
            parts so the team can trace the time.
          </p>
          <label className="pn-trace__label" htmlFor="pn-trace-note">
            Description (required)
          </label>
          <textarea
            id="pn-trace-note"
            className="pn-trace__textarea"
            rows={5}
            value={note}
            disabled={disabled}
            onChange={(event) => {
              onNoteChange(event.target.value);
              if (confirmed) {
                onClear();
              }
            }}
            placeholder="Example: Cutting angle for Frame A, using 2×4 pine and plate brackets…"
          />
          {!confirmed && (
            <p className="pn-trace__counter" aria-live="polite">
              {ready ? "Ready — you can continue." : `${remaining} more characters needed.`}
            </p>
          )}
          {!confirmed ? (
            <Button type="button" block disabled={disabled || !ready} onClick={handleConfirm}>
              Save description &amp; continue to hours
            </Button>
          ) : (
            <p className="pn-search__notice">
              {variant === "entry"
                ? "Description saved. Tap Enter Hours below."
                : "Description saved. Tap the large “Enter hours” button below."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export const NO_PN_TRACE_MIN_CHARS = MIN_NOTE_CHARS;

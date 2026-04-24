export function formatHours(minutes) {
  return `${(Number(minutes || 0) / 60).toFixed(2)} h`;
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}


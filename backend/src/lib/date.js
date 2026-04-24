export function toEntryDate(value = new Date()) {
  return new Date(value).toISOString().slice(0, 10);
}


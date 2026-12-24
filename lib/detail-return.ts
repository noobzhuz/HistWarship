export function detailReturn(value: unknown) {
  return typeof value === "string" && /^\/(ships|sites)\/[a-zA-Z0-9_-]{1,180}$/.test(value) ? value : "";
}

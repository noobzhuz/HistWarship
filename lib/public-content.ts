const INTERNAL_SOURCE_NOTE_SENTENCES = [
  "Original Warship Explorer Basic summary.",
] as const;

export function cleanPublicSourceNotes(value: string | null | undefined) {
  if (!value) return null;

  const cleaned = INTERNAL_SOURCE_NOTE_SENTENCES.reduce(
    (text, sentence) => text.replaceAll(sentence, ""),
    value,
  )
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .trim();

  return cleaned || null;
}

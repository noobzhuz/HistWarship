const reserved = new Set([
  "admin", "administrator", "support", "official", "system", "moderator",
  "root", "api", "auth", "settings", "account", "help", "warshipexplorer",
]);

type Validation<T> = { value: T } | { error: string };

export function validateUsername(input: string): Validation<string> {
  const name = input.trim();
  if (!/^[A-Za-z0-9_]{3,24}$/.test(name)) {
    return { error: "Use 3–24 letters (A–Z), numbers or underscores for your username." };
  }
  const value = name.toLowerCase();
  return reserved.has(value) ? { error: "That username is reserved. Choose another." } : { value };
}

function containsEmail(text: string) {
  return /[^\s@]@[^\s@]/u.test(text);
}

export function validateDisplayName(input: string): Validation<string> {
  const value = input.trim();
  if (!value || Array.from(value).length > 50) return { error: "Enter a display name of 1–50 characters." };
  if (containsEmail(value)) return { error: "Use a public display name without an email address." };
  return { value };
}

export function validateBio(input: string | null): Validation<string | null> {
  const value = input?.trim() || null;
  if (value && Array.from(value).length > 300) return { error: "Keep your bio to 300 characters." };
  if (value && containsEmail(value)) return { error: "Remove email addresses from your bio." };
  return { value };
}

// Preserve legitimate historical names even if they exceed today's edit limit.
export function publicName(value: string | null) {
  return value?.trim() && !containsEmail(value) ? value.trim() : "Community contributor";
}

export function publicAvatar(value: string | null) {
  if (!value?.startsWith("https://")) return null;
  try {
    return containsEmail(decodeURIComponent(value)) ? null : value;
  } catch {
    return null;
  }
}

export function profileDestination(viewer: { username: string | null } | null) {
  if (!viewer) return "/auth/login";
  return viewer.username ? "/u/" + viewer.username : "/account/complete";
}

export const authorSelect = { displayName: true, avatarUrl: true, username: true } as const;

export type AuthorProfile = Record<keyof typeof authorSelect, string | null>;

export function publicAuthor(author: AuthorProfile) {
  return {
    authorName: publicName(author.displayName),
    avatarUrl: publicAvatar(author.avatarUrl),
    authorUsername: author.username ?? null,
  };
}

export type PublicAuthor = ReturnType<typeof publicAuthor>;

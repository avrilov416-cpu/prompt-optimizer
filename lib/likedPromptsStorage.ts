export const LIKED_PROMPTS_STORAGE_KEY = "likedPrompts";

export function readLikedPromptsFromStorage(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LIKED_PROMPTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string");
  } catch {
    return [];
  }
}

export function persistLikedPrompts(ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LIKED_PROMPTS_STORAGE_KEY,
      JSON.stringify(ids),
    );
  } catch (e) {
    console.error("[likedPromptsStorage] setItem failed:", e);
  }
}

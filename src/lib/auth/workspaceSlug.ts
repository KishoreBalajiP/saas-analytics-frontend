/**
 * onboarding: the remembered workspace slug for sign-in. Same key the
 * session writes on login (`saas.tenantSlug`); falls back to memory when
 * localStorage is unavailable (private mode, blocked storage).
 */
const KEY = "saas.tenantSlug";
let memory: string | null = null;

/** True for a raw workspace id, which must never be shown as a name. */
export function isWorkspaceId(value: string) {
  return /^[a-f0-9]{24}$/i.test(value);
}

export function getRememberedWorkspace(): string | null {
  try {
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem(KEY);
      return stored && !isWorkspaceId(stored) ? stored : memory;
    }
  } catch {
    /* storage blocked: use the in-memory copy */
  }
  return memory;
}

export function rememberWorkspace(slug: string) {
  memory = slug;
  try {
    window.localStorage.setItem(KEY, slug);
  } catch {
    /* ignore */
  }
}

export function forgetWorkspace() {
  memory = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

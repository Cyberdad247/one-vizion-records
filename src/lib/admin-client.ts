// Client-side admin session helpers. The token is stored in localStorage and
// sent as "Authorization: Bearer <token>" to admin API routes.

const TOKEN_KEY = 'ovr_admin_token';

export function getAdminToken(): string | null {
    if (typeof window === 'undefined') return null;
    try {
        return window.localStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
}

export function setAdminToken(token: string): void {
    try {
        window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
        // Storage may be blocked; the session then lasts for this page only.
    }
}

export function clearAdminToken(): void {
    try {
        window.localStorage.removeItem(TOKEN_KEY);
    } catch {
        // Ignore storage errors.
    }
}

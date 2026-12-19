import { NextRequest, NextResponse } from 'next/server';

/**
 * Security helpers for the admin console's server-side API proxy.
 *
 * The proxy authenticates to the backend with the staff member's httpOnly
 * session cookies, so it is a CSRF target: any site could make an
 * administrator's browser POST to it. Every request must therefore:
 *   - come from our own pages (same-origin `Origin`, or `Sec-Fetch-Site: same-origin`),
 *   - carry a JSON content type (a cross-site HTML form cannot send one
 *     without a CORS preflight, which we never grant),
 *   - target an allow-listed backend endpoint.
 */

const isProd = process.env.NODE_ENV === 'production';

/** Extra origins allowed to call the proxy (comma-separated), e.g. a staging domain. */
const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

function requestHost(request: NextRequest): string | null {
    return request.headers.get('x-forwarded-host') || request.headers.get('host');
}

/** Returns a 403 response when the request does not come from our own pages. */
export function rejectCrossSite(request: NextRequest): NextResponse | null {
    const origin = request.headers.get('origin');
    const fetchSite = request.headers.get('sec-fetch-site');

    if (origin) {
        let originHost: string;
        try {
            originHost = new URL(origin).host;
        } catch {
            return proxyError(403, 'CSRF_REJECTED', 'invalid Origin header');
        }
        const host = requestHost(request);
        if ((host && originHost === host) || extraOrigins.includes(origin.replace(/\/$/, ''))) {
            return null;
        }
        return proxyError(403, 'CSRF_REJECTED', 'cross-site request refused');
    }

    // No Origin header: only accept what the browser itself labels same-origin.
    if (fetchSite === 'same-origin') {
        return null;
    }
    return proxyError(403, 'CSRF_REJECTED', 'cross-site request refused (missing Origin)');
}

/** True when the request body is declared as JSON. */
export function isJSONRequest(request: NextRequest): boolean {
    const ct = (request.headers.get('content-type') || '').toLowerCase();
    return ct.split(';')[0].trim() === 'application/json';
}

/**
 * Backend endpoints the admin console may reach through the proxy. Anything
 * else (customer money-moving routes, webhooks, …) is refused, so a stolen or
 * forged proxy call cannot be turned into a generic backend client.
 */
const ALLOWED_PREFIXES = ['admin/', 'auth/', 'maintenance', 'profile', 'security'];

/**
 * Normalises a client-supplied endpoint ("/admin/users?page=1",
 * "/api/v1/admin/users") into a backend-relative path + query, or returns null
 * when it is malformed or not allow-listed.
 */
export function normaliseEndpoint(endpoint: unknown): string | null {
    if (typeof endpoint !== 'string' || endpoint.length === 0 || endpoint.length > 2048) {
        return null;
    }
    let ep = endpoint.trim().replace(/^\/+/, '');
    if (ep.startsWith('api/v1/')) {
        ep = ep.slice('api/v1/'.length);
    }
    const [path, ...rest] = ep.split('?');
    const query = rest.join('?');
    // Path: plain segments only — no traversal, no scheme, no encoded tricks.
    if (!/^[A-Za-z0-9_-]+(\/[A-Za-z0-9_.-]+)*\/?$/.test(path) || path.split('/').some((s) => s === '.' || s === '..')) {
        return null;
    }
    if (/[\s#\\]/.test(query)) {
        return null;
    }
    const clean = path.replace(/\/$/, '');
    const allowed = ALLOWED_PREFIXES.some((p) =>
        p.endsWith('/') ? clean.startsWith(p) : clean === p || clean.startsWith(p + '/'),
    );
    if (!allowed) {
        return null;
    }
    return query ? `${path}?${query}` : path;
}

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

export function normaliseMethod(method: unknown): string | null {
    const m = typeof method === 'string' ? method.toUpperCase() : 'GET';
    return ALLOWED_METHODS.has(m) ? m : null;
}

/** Access-token cookie lifetime — matches the backend JWT access expiry (30 min default). */
export const ACCESS_COOKIE_MAX_AGE = Number(process.env.ACCESS_COOKIE_MAX_AGE_SECONDS || 30 * 60);
/** Refresh-token cookie lifetime — matches the backend refresh expiry (7 days default). */
export const REFRESH_COOKIE_MAX_AGE = Number(process.env.REFRESH_COOKIE_MAX_AGE_SECONDS || 7 * 24 * 60 * 60);

/** Session cookies: httpOnly, Secure in production, SameSite=Strict (never sent cross-site). */
export function sessionCookie(maxAge: number) {
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: 'strict' as const,
        path: '/',
        maxAge,
    };
}

/** Non-sensitive UI hint cookie (readable by JS). */
export function uiCookie(maxAge: number) {
    return { ...sessionCookie(maxAge), httpOnly: false };
}

/** Generic error body — never leak internal error messages to the browser. */
export function proxyError(status: number, code: string, message: string) {
    return NextResponse.json({ success: false, error: { code, message } }, { status });
}

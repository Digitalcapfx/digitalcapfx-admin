import { NextRequest, NextResponse } from 'next/server';

import {
    ACCESS_COOKIE_MAX_AGE,
    REFRESH_COOKIE_MAX_AGE,
    isJSONRequest,
    normaliseEndpoint,
    normaliseMethod,
    proxyError,
    rejectCrossSite,
    sessionCookie,
    uiCookie,
} from '../_lib/security';

const getAccountTypeFromToken = (token: string): string | null => {
    try {
        const payloadPart = token.split('.')[1];
        const decoded = Buffer.from(payloadPart, 'base64').toString('utf-8');
        const payload = JSON.parse(decoded);
        return payload?.account_type || null;
    } catch {
        return null;
    }
};

type TokenPair = { accessToken: string; refreshToken: string };

/**
 * In-flight refreshes, keyed by the refresh token being exchanged.
 *
 * SECURITY: the key MUST be the caller's own refresh token. A single shared
 * promise (the previous design) let two administrators refreshing at the same
 * moment receive each other's session tokens. Keying by token still
 * de-duplicates concurrent refreshes of the SAME session (the backend rotates
 * refresh tokens, so a second exchange of the same token would fail).
 */
const inflightRefreshes = new Map<string, Promise<TokenPair | null>>();

function refreshSession(backendUrl: string, refreshToken: string): Promise<TokenPair | null> {
    const pending = inflightRefreshes.get(refreshToken);
    if (pending) {
        return pending;
    }
    const p = (async (): Promise<TokenPair | null> => {
        try {
            const refreshRes = await fetch(`${backendUrl}/auth/token/refresh`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ refresh_token: refreshToken }),
            });
            if (refreshRes.status < 200 || refreshRes.status >= 300) {
                return null;
            }
            const refreshData = await refreshRes.json().catch(() => null);
            const dataObj = refreshData?.data || refreshData;
            const accessToken = dataObj?.access_token || dataObj?.accessToken || null;
            const newRefresh = dataObj?.refresh_token || dataObj?.refreshToken || refreshToken;
            return accessToken ? { accessToken, refreshToken: newRefresh } : null;
        } catch {
            console.error('[ADMIN API PROXY] token refresh failed');
            return null;
        } finally {
            // Keep the result briefly so near-simultaneous requests of the same
            // session reuse it, then forget it.
            setTimeout(() => inflightRefreshes.delete(refreshToken), 5_000);
        }
    })();
    inflightRefreshes.set(refreshToken, p);
    return p;
}

function setSessionCookies(res: NextResponse, accessToken: string, refreshToken?: string) {
    res.cookies.set('admin_noe_token', accessToken, sessionCookie(ACCESS_COOKIE_MAX_AGE));
    if (refreshToken) {
        res.cookies.set('admin_noe_refresh_token', refreshToken, sessionCookie(REFRESH_COOKIE_MAX_AGE));
    }
    const accType = getAccountTypeFromToken(accessToken);
    if (accType) {
        res.cookies.set('admin_account_type', accType, uiCookie(REFRESH_COOKIE_MAX_AGE));
    }
}

export async function POST(request: NextRequest) {
    // SECURITY: CSRF — only our own pages may drive the proxy.
    const crossSite = rejectCrossSite(request);
    if (crossSite) {
        return crossSite;
    }
    if (!isJSONRequest(request)) {
        return proxyError(415, 'UNSUPPORTED_MEDIA_TYPE', 'JSON body required');
    }

    const backendUrl = process.env.BACKEND_API_URL;
    if (!backendUrl) {
        return proxyError(500, 'PROXY_MISCONFIGURED', 'backend not configured');
    }

    try {
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') {
            return proxyError(400, 'VALIDATION_ERROR', 'invalid request body');
        }
        const { endpoint: rawEndpoint, method: rawMethod = 'GET', body: reqBody, headers = {} } = body;

        // SECURITY: only allow-listed backend endpoints and standard methods.
        const endpoint = normaliseEndpoint(rawEndpoint);
        if (!endpoint) {
            return proxyError(403, 'ENDPOINT_NOT_ALLOWED', 'endpoint not allowed');
        }
        const method = normaliseMethod(rawMethod);
        if (!method) {
            return proxyError(405, 'METHOD_NOT_ALLOWED', 'method not allowed');
        }

        const targetUrl = `${backendUrl.replace(/\/$/, '')}/${endpoint}`;

        const forwardHeaders = new Headers();
        forwardHeaders.set('Content-Type', 'application/json');
        // Only a Bearer Authorization header may be supplied by the page.
        const pageAuth = headers && typeof headers === 'object' ? (headers as Record<string, unknown>)['Authorization'] : undefined;
        if (typeof pageAuth === 'string' && pageAuth.startsWith('Bearer ')) {
            forwardHeaders.set('Authorization', pageAuth);
        }

        const cookieToken = request.cookies.get('admin_noe_token')?.value;
        if (cookieToken && !forwardHeaders.has('Authorization')) {
            forwardHeaders.set('Authorization', `Bearer ${cookieToken}`);
        }

        const fetchBody = reqBody && method !== 'GET' ? JSON.stringify(reqBody) : undefined;

        let response = await fetch(targetUrl, { method, headers: forwardHeaders, body: fetchBody });

        const isAuthEndpoint = endpoint.startsWith('auth/');
        let refreshed: TokenPair | null = null;

        if (response.status === 401 && !isAuthEndpoint) {
            const refreshToken = request.cookies.get('admin_noe_refresh_token')?.value;
            if (refreshToken) {
                refreshed = await refreshSession(backendUrl, refreshToken);
                if (refreshed) {
                    forwardHeaders.set('Authorization', `Bearer ${refreshed.accessToken}`);
                    response = await fetch(targetUrl, { method, headers: forwardHeaders, body: fetchBody });
                }
            }
        }

        const resBodyText = await response.text();
        let parsedData: any;
        try {
            parsedData = JSON.parse(resBodyText);
        } catch {
            parsedData = resBodyText;
        }

        const res = NextResponse.json(parsedData, { status: response.status });

        if (refreshed) {
            setSessionCookies(res, refreshed.accessToken, refreshed.refreshToken);
        } else if (response.status >= 200 && response.status < 300 && isAuthEndpoint && parsedData?.success && parsedData?.data?.access_token) {
            setSessionCookies(res, parsedData.data.access_token, parsedData.data.refresh_token);
        }

        // Only a 401 (session invalid even after a refresh attempt) ends the
        // session. A 403 means "authenticated but not allowed" (missing
        // permission, TOTP_REQUIRED...): the session must survive it, otherwise
        // a staff member could never reach the TOTP enrolment screen.
        if ((response.status === 401 && !isAuthEndpoint) || endpoint.startsWith('auth/logout')) {
            res.cookies.delete('admin_noe_token');
            res.cookies.delete('admin_noe_refresh_token');
            res.cookies.delete('admin_account_type');
        }

        return res;
    } catch {
        console.error('[ADMIN API PROXY] request failed');
        return proxyError(502, 'PROXY_FAILURE', 'the service is temporarily unavailable');
    }
}

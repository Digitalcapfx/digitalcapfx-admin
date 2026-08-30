import { NextRequest, NextResponse } from 'next/server';

const getAccountTypeFromToken = (token: string): string | null => {
    try {
        const payloadPart = token.split('.')[1];
        const decoded = Buffer.from(payloadPart, 'base64').toString('utf-8');
        const payload = JSON.parse(decoded);
        return payload?.account_type || null;
    } catch (e) {
        return null;
    }
};

// Module-level active token refresh Promise to prevent concurrent request race conditions in Admin portal
let activeAdminRefreshPromise: Promise<{ accessToken: string; refreshToken: string } | null> | null = null;

async function performAdminTokenRefresh(backendUrl: string, refreshToken: string) {
    if (activeAdminRefreshPromise) {
        return activeAdminRefreshPromise;
    }

    activeAdminRefreshPromise = (async () => {
        try {
            const refreshRes = await fetch(`${backendUrl}/auth/token/refresh`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    refresh_token: refreshToken,
                    refreshToken: refreshToken,
                }),
            });

            const refreshText = await refreshRes.text();
            let refreshData: any;
            try {
                refreshData = JSON.parse(refreshText);
            } catch (e) {
                refreshData = null;
            }

            if (refreshRes.status >= 200 && refreshRes.status < 300 && refreshData) {
                const dataObj = refreshData?.data || refreshData;
                const newAccessToken =
                    dataObj?.access_token ||
                    dataObj?.accessToken ||
                    dataObj?.token ||
                    refreshData?.access_token ||
                    refreshData?.accessToken ||
                    refreshData?.token ||
                    null;

                const newRefreshToken =
                    dataObj?.refresh_token ||
                    dataObj?.refreshToken ||
                    refreshData?.refresh_token ||
                    refreshData?.refreshToken ||
                    refreshToken;

                if (newAccessToken) {
                    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
                }
            }
            return null;
        } catch (err) {
            console.error('[ADMIN API PROXY] Token refresh failure:', err);
            return null;
        } finally {
            setTimeout(() => {
                activeAdminRefreshPromise = null;
            }, 100);
        }
    })();

    return activeAdminRefreshPromise;
}

export async function POST(request: NextRequest) {
    const backendUrl = process.env.BACKEND_API_URL;
    if (!backendUrl) {
        return NextResponse.json({ success: false, error: 'BACKEND_API_URL not configured' }, { status: 500 });
    }

    try {
        const body = await request.json();
        const { endpoint, method = 'GET', body: reqBody, headers = {} } = body;

        if (!endpoint) {
            return NextResponse.json({ success: false, error: 'Missing endpoint' }, { status: 400 });
        }

        let cleanedEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint;
        if (backendUrl.endsWith('/api/v1') && cleanedEndpoint.startsWith('api/v1/')) {
            cleanedEndpoint = cleanedEndpoint.slice(7);
        }
        const targetUrl = `${backendUrl}/${cleanedEndpoint}`;

        const forwardHeaders = new Headers();
        forwardHeaders.set('Content-Type', 'application/json');

        Object.entries(headers).forEach(([key, val]) => {
            if (val) forwardHeaders.set(key, String(val));
        });

        let cookieToken = request.cookies.get('admin_noe_token')?.value;
        if (cookieToken && !forwardHeaders.has('Authorization')) {
            forwardHeaders.set('Authorization', `Bearer ${cookieToken}`);
        }

        const fetchBody = reqBody ? JSON.stringify(reqBody) : undefined;

        let response = await fetch(targetUrl, {
            method: method.toUpperCase(),
            headers: forwardHeaders,
            body: fetchBody,
        });

        const isAuthEndpoint =
            endpoint.includes('/auth/') ||
            endpoint.includes('/login') ||
            endpoint.includes('/register');
        let newAccessToken: string | null = null;
        let newRefreshToken: string | null = null;
        let didRefresh = false;

        if (response.status === 401 && !isAuthEndpoint) {
            const refreshToken = request.cookies.get('admin_noe_refresh_token')?.value;
            if (refreshToken) {
                const refreshed = await performAdminTokenRefresh(backendUrl, refreshToken);
                if (refreshed && refreshed.accessToken) {
                    newAccessToken = refreshed.accessToken;
                    newRefreshToken = refreshed.refreshToken;
                    didRefresh = true;

                    forwardHeaders.set('Authorization', `Bearer ${newAccessToken}`);
                    response = await fetch(targetUrl, {
                        method: method.toUpperCase(),
                        headers: forwardHeaders,
                        body: fetchBody,
                    });
                }
            }
        }

        const resBodyText = await response.text();
        let parsedData: any;
        try {
            parsedData = JSON.parse(resBodyText);
        } catch (e) {
            parsedData = resBodyText;
        }

        const res = NextResponse.json(parsedData, { status: response.status });

        if (didRefresh && newAccessToken && newRefreshToken) {
            res.cookies.set('admin_noe_token', newAccessToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                path: '/',
                maxAge: 30 * 24 * 60 * 60,
            });
            res.cookies.set('admin_noe_refresh_token', newRefreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                path: '/',
                maxAge: 30 * 24 * 60 * 60,
            });
            const accType = getAccountTypeFromToken(newAccessToken);
            if (accType) {
                res.cookies.set('admin_account_type', accType, {
                    httpOnly: false,
                    secure: process.env.NODE_ENV === 'production',
                    path: '/',
                    maxAge: 30 * 24 * 60 * 60,
                });
            }
        } else if (response.status >= 200 && response.status < 300 && isAuthEndpoint && parsedData?.success && parsedData?.data) {
            const data = parsedData.data;
            if (data.access_token) {
                res.cookies.set('admin_noe_token', data.access_token, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    path: '/',
                    maxAge: 30 * 24 * 60 * 60,
                });
                const accType = getAccountTypeFromToken(data.access_token);
                if (accType) {
                    res.cookies.set('admin_account_type', accType, {
                        httpOnly: false,
                        secure: process.env.NODE_ENV === 'production',
                        path: '/',
                        maxAge: 30 * 24 * 60 * 60,
                    });
                }
            }
            if (data.refresh_token) {
                res.cookies.set('admin_noe_refresh_token', data.refresh_token, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === 'production',
                    path: '/',
                    maxAge: 30 * 24 * 60 * 60,
                });
            }
        }

        if (((response.status === 401 || response.status === 403) && !isAuthEndpoint) || endpoint.includes('/auth/logout')) {
            res.cookies.delete('admin_noe_token');
            res.cookies.delete('admin_noe_refresh_token');
            res.cookies.delete('admin_account_type');
        }

        return res;
    } catch (error: any) {
        console.error('ADMIN API Proxy POST handler error:', error);
        return NextResponse.json({ success: false, error: error.message || 'Proxy failure' }, { status: 502 });
    }
}

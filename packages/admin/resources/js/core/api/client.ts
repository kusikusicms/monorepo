/**
 * Minimal HTTP client for the KusikusiCMS JSON API (kusikusicms/api).
 *
 * The admin is served from the same domain as the API, so it authenticates with Sanctum's SPA
 * cookie session instead of a bearer token. That keeps credentials out of JavaScript storage:
 * - every request sends cookies (`credentials: 'include'`);
 * - state-changing requests carry the `X-XSRF-TOKEN` header, copied from the XSRF-TOKEN cookie
 *   that `GET /sanctum/csrf-cookie` sets. Laravel rejects them with 419 without it.
 *
 * Errors under the API prefix always use the envelope `{message, code, errors?}`; they are thrown as
 * {@link ApiError} so views can show `message` and branch on the stable `code`.
 *
 * Usage:
 * ```ts
 * const { data } = await api.get<{ data: Entity[] }>('/entities', { model: 'page' })
 * await api.put(`/entities/${id}/contents/en`, { title: 'About' })
 * ```
 */
import { getConfig } from '../config'

/** The error envelope returned by kusikusicms/api. */
export interface ApiErrorBody {
    message: string
    code: string
    errors?: Record<string, string[]>
}

/**
 * An API request that failed with a non-2xx status, or could not be sent at all (status 0,
 * code "network_error").
 */
export class ApiError extends Error {
    constructor(
        /** HTTP status, or 0 when the request never got a response. */
        public readonly status: number,
        /** Stable machine code from the envelope, e.g. "invalid_credentials", "validation_failed". */
        public readonly code: string,
        message: string,
        /** Validation messages by field, present on 422 validation errors. */
        public readonly errors: Record<string, string[]> = {},
    ) {
        super(message)
        this.name = 'ApiError'
    }
}

/** Query string values; arrays are joined with commas, as the API expects (e.g. `fields=title,slug`). */
export type Query = Record<string, string | number | boolean | Array<string | number> | null | undefined>

export interface RequestOptions {
    query?: Query
    body?: unknown
    /**
     * Do not call the unauthorized handler on 401. Used by `GET /me`, where a 401 just means
     * "not signed in" and is handled by the caller.
     */
    ignoreUnauthorized?: boolean
}

type UnauthorizedHandler = () => void

let unauthorizedHandler: UnauthorizedHandler | null = null

/**
 * Register what to do when any request returns 401 (the session expired or was revoked).
 * The router uses it to send the user to the login page; the client stays free of router imports.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
    unauthorizedHandler = handler
}

/** Read a cookie by name from document.cookie. */
function readCookie(name: string): string | null {
    const match = document.cookie.split('; ').find((part) => part.startsWith(`${name}=`))

    return match ? decodeURIComponent(match.slice(name.length + 1)) : null
}

/**
 * Ask Sanctum for a fresh XSRF-TOKEN cookie. Called before signing in, and after a 419 (the CSRF
 * token rotates on login/logout and expires with the session).
 */
export async function refreshCsrfCookie(): Promise<void> {
    await fetch(getConfig().csrfCookieUrl, {
        credentials: 'include',
        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
    })
}

/** Build the full URL of an API path (relative to the API prefix) with its query string. */
export function apiUrl(path: string, query?: Query): string {
    const url = `${getConfig().apiPrefix.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
    const params = new URLSearchParams()

    for (const [key, value] of Object.entries(query ?? {})) {
        if (value === null || value === undefined) {
            continue
        }
        params.append(key, Array.isArray(value) ? value.join(',') : String(value))
    }

    const search = params.toString()

    return search ? `${url}?${search}` : url
}

/** Turn a failed response into an ApiError, tolerating bodies that are not the API envelope. */
async function toApiError(response: Response): Promise<ApiError> {
    let body: Partial<ApiErrorBody> = {}

    try {
        body = (await response.json()) as Partial<ApiErrorBody>
    } catch {
        // Not JSON (e.g. a proxy error page): keep the defaults below.
    }

    return new ApiError(
        response.status,
        body.code ?? `http_${response.status}`,
        body.message ?? (response.statusText || 'Request failed'),
        body.errors ?? {},
    )
}

/**
 * Send a request to the API and return the decoded JSON body (or `undefined` for 204 responses).
 *
 * On 419 (CSRF token missing or expired) it refreshes the CSRF cookie and retries once, so a tab
 * left open across a session rotation keeps working. On 401 it calls the unauthorized handler.
 *
 * @throws {ApiError} for any non-2xx response or network failure.
 */
export async function request<T = unknown>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const send = async (): Promise<Response> => {
        const headers: Record<string, string> = {
            Accept: 'application/json',
            // Lets Laravel know this is an XHR, so it never answers with an HTML redirect.
            'X-Requested-With': 'XMLHttpRequest',
        }
        const xsrf = readCookie('XSRF-TOKEN')

        if (xsrf) {
            headers['X-XSRF-TOKEN'] = xsrf
        }
        if (options.body !== undefined) {
            headers['Content-Type'] = 'application/json'
        }

        try {
            return await fetch(apiUrl(path, options.query), {
                method,
                headers,
                credentials: 'include',
                body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
            })
        } catch (error) {
            throw new ApiError(0, 'network_error', error instanceof Error ? error.message : 'Network error')
        }
    }

    let response = await send()

    if (response.status === 419) {
        await refreshCsrfCookie()
        response = await send()
    }

    if (response.status === 401 && !options.ignoreUnauthorized) {
        unauthorizedHandler?.()
    }

    if (!response.ok) {
        throw await toApiError(response)
    }

    return response.status === 204 ? (undefined as T) : ((await response.json()) as T)
}

/** Shorthands for the HTTP verbs the API uses. */
export const api = {
    get: <T = unknown>(path: string, query?: Query, options: Omit<RequestOptions, 'query' | 'body'> = {}) =>
        request<T>('GET', path, { ...options, query }),
    post: <T = unknown>(path: string, body?: unknown) => request<T>('POST', path, { body }),
    put: <T = unknown>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
    patch: <T = unknown>(path: string, body?: unknown) => request<T>('PATCH', path, { body }),
    delete: <T = unknown>(path: string) => request<T>('DELETE', path),
}

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, apiUrl, setUnauthorizedHandler } from './client'

/** Build a JSON Response like the API returns. */
function json(status: number, body: unknown): Response {
    return new Response(status === 204 ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    })
}

describe('api client', () => {
    const fetchMock = vi.fn<typeof fetch>()

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock)
        window.KusikusiAdmin = { apiPrefix: '/api/v1', csrfCookieUrl: '/sanctum/csrf-cookie' }
        document.cookie = 'XSRF-TOKEN=abc%3D%3D'
    })

    afterEach(() => {
        fetchMock.mockReset()
        setUnauthorizedHandler(null)
        document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT'
    })

    it('builds URLs under the API prefix with comma-joined arrays and no empty values', () => {
        expect(apiUrl('/entities', { model: 'page', fields: ['title', 'slug'], lang: null })).toBe(
            '/api/v1/entities?model=page&fields=title%2Cslug',
        )
    })

    it('sends cookies, JSON headers and the decoded XSRF token', async () => {
        fetchMock.mockResolvedValueOnce(json(200, { data: { id: 1 } }))

        await api.post('/entities', { model: 'page' })

        const [url, init] = fetchMock.mock.calls[0]
        const headers = init?.headers as Record<string, string>
        expect(url).toBe('/api/v1/entities')
        expect(init?.credentials).toBe('include')
        expect(headers['X-XSRF-TOKEN']).toBe('abc==')
        expect(headers['Content-Type']).toBe('application/json')
        expect(init?.body).toBe('{"model":"page"}')
    })

    it('throws the error envelope as an ApiError', async () => {
        fetchMock.mockResolvedValueOnce(
            json(422, { message: 'The given data was invalid.', code: 'validation_failed', errors: { model: ['Required'] } }),
        )

        const error = await api.post('/entities', {}).catch((caught: unknown) => caught)

        expect(error).toBeInstanceOf(ApiError)
        expect(error).toMatchObject({ status: 422, code: 'validation_failed', errors: { model: ['Required'] } })
    })

    it('falls back to an http_<status> code when the body is not the envelope', async () => {
        fetchMock.mockResolvedValueOnce(new Response('<html>Bad gateway</html>', { status: 502, statusText: 'Bad Gateway' }))

        await expect(api.get('/me')).rejects.toMatchObject({ status: 502, code: 'http_502', message: 'Bad Gateway' })
    })

    it('refreshes the CSRF cookie and retries once on 419', async () => {
        fetchMock
            .mockResolvedValueOnce(json(419, { message: 'CSRF token mismatch.', code: 'csrf_mismatch' }))
            .mockResolvedValueOnce(new Response(null, { status: 204 }))
            .mockResolvedValueOnce(json(200, { data: 'ok' }))

        await expect(api.post('/auth/logout')).resolves.toEqual({ data: 'ok' })
        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
            '/api/v1/auth/logout',
            '/sanctum/csrf-cookie',
            '/api/v1/auth/logout',
        ])
    })

    it('calls the unauthorized handler on 401 unless the request opts out', async () => {
        const handler = vi.fn()
        setUnauthorizedHandler(handler)
        fetchMock.mockResolvedValue(json(401, { message: 'Unauthenticated.', code: 'unauthenticated' }))

        await expect(api.get('/entities')).rejects.toBeInstanceOf(ApiError)
        await expect(api.get('/me', undefined, { ignoreUnauthorized: true })).rejects.toBeInstanceOf(ApiError)

        expect(handler).toHaveBeenCalledTimes(1)
    })

    it('reports network failures as status 0', async () => {
        fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

        await expect(api.get('/me')).rejects.toMatchObject({ status: 0, code: 'network_error' })
    })
})

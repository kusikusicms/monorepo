import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createApp } from 'vue'
import { useAuthStore } from './auth'
import { useCapabilitiesStore } from './capabilities'
import { resetPlugin } from './reset'

function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const ada = { id: 1, name: 'Ada', email: 'ada@example.com' }

describe('auth store', () => {
    const fetchMock = vi.fn<typeof fetch>()

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock)
        window.KusikusiAdmin = { apiPrefix: '/api/v1', csrfCookieUrl: '/sanctum/csrf-cookie' }
        // Plugins only apply to pinia instances installed on an app.
        const pinia = createPinia()
        pinia.use(resetPlugin)
        createApp({}).use(pinia)
        setActivePinia(pinia)
    })

    afterEach(() => {
        fetchMock.mockReset()
    })

    it('loads the signed-in user from /me', async () => {
        fetchMock.mockResolvedValueOnce(json(200, { data: ada }))
        const auth = useAuthStore()

        await auth.fetchMe()

        expect(auth.user).toEqual(ada)
        expect(auth.isAuthenticated).toBe(true)
        expect(auth.checked).toBe(true)
    })

    it('treats a 401 from /me as signed out', async () => {
        fetchMock.mockResolvedValueOnce(json(401, { message: 'Unauthenticated.', code: 'unauthenticated' }))
        const auth = useAuthStore()

        await expect(auth.fetchMe()).resolves.toBeNull()
        expect(auth.isAuthenticated).toBe(false)
        expect(auth.checked).toBe(true)
    })

    it('gets the CSRF cookie before starting the session', async () => {
        fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(json(200, { data: ada }))
        const auth = useAuthStore()

        await auth.login({ email: 'ada@example.com', password: 'secret', remember: true })

        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/sanctum/csrf-cookie', '/api/v1/auth/session'])
        expect(JSON.parse(String(fetchMock.mock.calls[1][1]?.body))).toEqual({
            email: 'ada@example.com',
            password: 'secret',
            remember: true,
        })
        expect(auth.user).toEqual(ada)
    })

    it('rethrows login errors from the API', async () => {
        fetchMock
            .mockResolvedValueOnce(new Response(null, { status: 204 }))
            .mockResolvedValueOnce(json(422, { message: 'These credentials do not match our records.', code: 'invalid_credentials' }))
        const auth = useAuthStore()

        await expect(auth.login({ email: 'ada@example.com', password: 'wrong' })).rejects.toMatchObject({
            code: 'invalid_credentials',
        })
        expect(auth.isAuthenticated).toBe(false)
    })

    it('clears every store on logout, even when the session already expired', async () => {
        fetchMock
            .mockResolvedValueOnce(json(200, { data: ada }))
            .mockResolvedValueOnce(json(200, { data: { api: { version: 'v1', auth: { modes: ['token'] } }, packages: [] } }))
            .mockResolvedValueOnce(json(401, { message: 'Unauthenticated.', code: 'unauthenticated' }))
        const auth = useAuthStore()
        const capabilities = useCapabilitiesStore()
        await auth.fetchMe()
        await capabilities.load()

        await auth.logout()

        expect(auth.user).toBeNull()
        expect(auth.checked).toBe(true)
        expect(capabilities.data).toBeNull()
    })
})

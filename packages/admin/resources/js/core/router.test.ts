import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createAdminRouter, safeRedirect } from './router'
import { useAuthStore } from './stores/auth'

// The guard is under test, not the pages: skip loading Nuxt UI.
vi.mock('./layouts/DashboardLayout.vue', () => ({ default: { template: '<div />' } }))
vi.mock('./views/LoginView.vue', () => ({ default: { template: '<div />' } }))

describe('safeRedirect', () => {
    it('keeps paths inside the admin', () => {
        expect(safeRedirect('/entities/home?tab=contents')).toBe('/entities/home?tab=contents')
    })

    it('rejects other sites, protocol-relative URLs and non-strings', () => {
        expect(safeRedirect('https://evil.example')).toBe('/')
        expect(safeRedirect('//evil.example')).toBe('/')
        expect(safeRedirect(['/a'])).toBe('/')
        expect(safeRedirect(undefined)).toBe('/')
    })
})

describe('createAdminRouter', () => {
    const page = { template: '<div />' }

    function routerFor(user: { id: number; name: string; email: string } | null) {
        const auth = useAuthStore()
        auth.user = user
        auth.checked = true

        // Deliberately not the CMS pages: the core must work with any module.
        return createAdminRouter([
            { path: '', name: 'shelves', component: page },
            { path: 'books/:id', name: 'book', component: page },
            { path: 'help', name: 'help', component: page, meta: { public: true } },
        ])
    }

    beforeEach(() => {
        setActivePinia(createPinia())
    })

    it('sends signed-out users from a module page to the login, remembering the page', async () => {
        const router = routerFor(null)

        await router.push('/books/7')

        expect(router.currentRoute.value.name).toBe('login')
        expect(router.currentRoute.value.query.redirect).toBe('/books/7')
    })

    it('lets signed-out users open public module pages', async () => {
        const router = routerFor(null)

        await router.push('/help')

        expect(router.currentRoute.value.name).toBe('help')
    })

    it('opens module pages, and the home page for unknown URLs, when signed in', async () => {
        const router = routerFor({ id: 1, name: 'Ada', email: 'ada@example.com' })

        await router.push('/books/7')
        expect(router.currentRoute.value.name).toBe('book')

        await router.push('/does/not/exist')
        expect(router.currentRoute.value.name).toBe('shelves')
    })
})

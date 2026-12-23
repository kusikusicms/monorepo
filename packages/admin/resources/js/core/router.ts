/**
 * Routes of the admin SPA, and the guard that keeps pages behind the login.
 *
 * History mode is used, so URLs look like /admin/entities/home instead of /admin#/entities/home.
 * That needs the server to answer every /admin/* URL with the SPA shell, which is why
 * routes/web.php has a catch-all route inside the admin prefix.
 *
 * Adding a page: add a child of the dashboard layout route below. Pages are private by default;
 * set `meta: { public: true }` for pages reachable without signing in.
 */
import { createRouter, createWebHistory, type RouteLocationRaw, type Router } from 'vue-router'
import { getConfig } from './config'
import { setUnauthorizedHandler } from './api/client'
import { useAuthStore } from './stores/auth'

declare module 'vue-router' {
    interface RouteMeta {
        /** Reachable without signing in. */
        public?: boolean
        /** Page title, shown in the navbar and the browser tab. */
        title?: string
    }
}

/**
 * Accept a post-login redirect only if it is a path inside the admin (starts with one "/"), so a
 * crafted link such as /admin/login?redirect=//evil.example cannot send users to another site.
 */
export function safeRedirect(value: unknown): string {
    return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/'
}

/**
 * Create the router, using the admin prefix from the runtime config as the history base, and wire
 * the API client so an expired session (401 on any request) sends the user back to the login.
 * Pinia must be installed on the app before the router.
 */
export function createAdminRouter(): Router {
    const router = createRouter({
        history: createWebHistory(getConfig().basePath),
        routes: [
            {
                path: '/login',
                name: 'login',
                component: () => import('./views/LoginView.vue'),
                meta: { public: true, title: 'Sign in' },
            },
            {
                path: '/',
                component: () => import('./layouts/DashboardLayout.vue'),
                children: [
                    {
                        path: '',
                        name: 'dashboard',
                        component: () => import('../cms/views/DashboardView.vue'),
                        meta: { title: 'Dashboard' },
                    },
                ],
            },
            {
                // Unknown admin URLs go to the dashboard rather than a blank page.
                path: '/:pathMatch(.*)*',
                redirect: { name: 'dashboard' },
            },
        ],
    })

    // Before the first page renders, ask the API who is signed in (once), then guard private pages.
    router.beforeEach(async (to): Promise<true | RouteLocationRaw> => {
        const auth = useAuthStore()

        if (!auth.checked) {
            await auth.fetchMe()
        }

        if (to.name === 'login' && auth.isAuthenticated) {
            return safeRedirect(to.query.redirect)
        }

        if (!to.meta.public && !auth.isAuthenticated) {
            return { name: 'login', query: { redirect: to.fullPath } }
        }

        return true
    })

    router.afterEach((to) => {
        const { appName } = getConfig()
        document.title = to.meta.title ? `${to.meta.title} · ${appName}` : `${appName} · Admin`
    })

    setUnauthorizedHandler(() => {
        useAuthStore().clear()
        const current = router.currentRoute.value

        if (!current.meta.public) {
            void router.push({ name: 'login', query: { redirect: current.fullPath } })
        }
    })

    return router
}

/**
 * Routes of the admin SPA.
 *
 * History mode is used, so URLs look like /admin/entities/home instead of /admin#/entities/home.
 * That needs the server to answer every /admin/* URL with the SPA shell, which is why
 * routes/web.php has a catch-all route inside the admin prefix.
 */
import { createRouter, createWebHistory, type Router } from 'vue-router'
import { getConfig } from './config'

/**
 * Create the router, using the admin prefix from the runtime config as the history base.
 */
export function createAdminRouter(): Router {
    return createRouter({
        history: createWebHistory(getConfig().basePath),
        routes: [
            {
                path: '/',
                name: 'dashboard',
                component: () => import('./views/DashboardView.vue'),
            },
        ],
    })
}

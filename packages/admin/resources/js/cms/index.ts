/**
 * The generic CMS module: the standard screens for managing content, and their menu entries.
 *
 * Adding a page: add its route and, if it belongs in the sidebar, its navigation entry here. Entries for
 * features that are not built yet are disabled, so the structure of the admin is visible from the start.
 */
import type { AdminModule } from '../core/module'

export const cmsModule: AdminModule = {
    routes: [
        {
            path: '',
            name: 'dashboard',
            component: () => import('./views/DashboardView.vue'),
            meta: { title: 'Dashboard' },
        },
    ],
    navigation: [
        { label: 'Dashboard', icon: 'i-lucide-house', to: { name: 'dashboard' } },
        { label: 'Content', icon: 'i-lucide-folder-tree', disabled: true },
        { label: 'Media', icon: 'i-lucide-image', disabled: true },
        { label: 'Access', icon: 'i-lucide-shield', disabled: true },
    ],
}

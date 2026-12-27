/**
 * The generic CMS module: the standard screens for managing content, and their menu entries.
 *
 * Adding a page: add its route and, if it belongs in the sidebar, its navigation entry here. Entries for
 * features that are not built yet are disabled, so the structure of the admin is visible from the start.
 */
import type { AdminModule } from '../core/module'
import { entityTreeRoute } from './entityTree'

export const cmsModule: AdminModule = {
    routes: [
        {
            path: '',
            name: 'dashboard',
            component: () => import('./views/DashboardView.vue'),
            meta: { title: 'Dashboard' },
        },
        // The website. Its root is fixed: other root entities have their own section.
        entityTreeRoute({
            path: 'content',
            name: 'content',
            title: 'Content',
            root: { id: 'home', model: 'Home' },
            setupHint: 'Projects made with the KusikusiCMS starter can create it with: php artisan db:seed --class=HomeSeeder',
        }),
    ],
    navigation: [
        // exact: its URL is the start of every other one, so it would always look active.
        { label: 'Dashboard', icon: 'i-lucide-house', to: { name: 'dashboard' }, exact: true },
        { label: 'Content', icon: 'i-lucide-folder-tree', to: { name: 'content' } },
        { label: 'Media', icon: 'i-lucide-image', disabled: true },
        { label: 'Access', icon: 'i-lucide-shield', disabled: true },
    ],
}

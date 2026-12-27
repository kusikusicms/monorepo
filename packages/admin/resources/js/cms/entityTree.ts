import type { RouteRecordRaw } from 'vue-router'
import type { TreeRoot } from './composables/useEntityPage'

export interface EntityTreeOptions {
    /** URL of the section, without slashes: "content" gives /admin/content and /admin/content/{id}. */
    path: string
    name: string
    title: string
    root: TreeRoot
    /** How to create the root, shown when it is missing. */
    setupHint?: string
}

/**
 * A section that manages the tree under one root entity (views/EntityTreeView.vue).
 *
 * Every root entity gets its own section and menu entry, instead of one screen listing all of them. For example:
 *
 *     entityTreeRoute({ path: 'categories', name: 'categories', title: 'Categories', root: { id: 'categories', model: 'Categories' } })
 */
export function entityTreeRoute({ path, name, title, root, setupHint }: EntityTreeOptions): RouteRecordRaw {
    return {
        path: `${path}/:id?`,
        name,
        component: () => import('./views/EntityTreeView.vue'),
        props: (route) => ({ id: String(route.params.id || root.id), root, routeName: name, title, setupHint }),
        meta: { title },
    }
}

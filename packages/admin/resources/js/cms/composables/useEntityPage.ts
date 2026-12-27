/**
 * Loads an entity of a section of the admin together with its ancestors, and decides what the page shows.
 *
 * A section (such as Content) is the tree under one root entity. Entities of other trees are "not found" in it,
 * because each tree has its own section.
 */
import { ref, shallowRef } from 'vue'
import { api, ApiError } from '../../core/api/client'
import { errorMessage } from '../entities'
import { useModelsStore } from '../stores/models'
import type { Entity, Page } from '../types'

/** The entity a section starts at. */
export interface TreeRoot {
    id: string
    model: string
}

export type EntityPageState =
    | 'loading'
    | 'ready'
    /** The root does not exist, or is of another model: the site is not set up. */
    | 'missing-root'
    /** The root exists but the user may not view it: list what they can view under it. */
    | 'restricted-root'
    | 'not-found'
    | 'forbidden'
    | 'error'

/**
 * Whether the entity belongs to another tree. `ancestors` goes from the closest one up and only has those the user
 * may view, so when the top one has a parent we cannot tell and give it the benefit of the doubt.
 */
export function isOutsideTree(entity: Entity, ancestors: Entity[], rootId: string): boolean {
    const top = ancestors.at(-1) ?? entity

    return top.id !== rootId && top.parent_entity_id === null
}

export function useEntityPage(root: TreeRoot) {
    const models = useModelsStore()
    const state = ref<EntityPageState>('loading')
    const entity = shallowRef<Entity | null>(null)
    /** From the root down to the parent. */
    const ancestors = shallowRef<Entity[]>([])
    const error = ref('')
    let lastLoad = 0

    async function load(id: string): Promise<void> {
        // A slow response must not replace the page the user moved on to.
        const current = ++lastLoad
        const isRoot = id === root.id
        state.value = 'loading'

        try {
            await models.load()

            const path = `/entities/${encodeURIComponent(id)}`
            const lang = models.defaultLanguage
            const { data } = await api.get<{ data: Entity }>(path, { include: 'contents', lang })
            const parents = data.parent_entity_id === null
                ? []
                : (await api.get<Page<Entity>>(`${path}/ancestors`, { with_contents: 1, lang, per_page: 100 })).data

            if (current !== lastLoad) {
                return
            }
            if (isRoot && data.model !== root.model) {
                state.value = 'missing-root'
            } else if (isOutsideTree(data, parents, root.id)) {
                state.value = 'not-found'
            } else {
                entity.value = data
                ancestors.value = [...parents].reverse()
                state.value = 'ready'
            }
        } catch (caught) {
            if (current !== lastLoad) {
                return
            }
            const status = caught instanceof ApiError ? caught.status : 0

            if (status === 404) {
                state.value = isRoot ? 'missing-root' : 'not-found'
            } else if (status === 403) {
                state.value = isRoot ? 'restricted-root' : 'forbidden'
            } else {
                error.value = errorMessage(caught)
                state.value = 'error'
            }
        }
    }

    return { state, entity, ancestors, error, load }
}

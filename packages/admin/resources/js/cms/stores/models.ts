/**
 * What the site's entity models look like, from `GET /models`: their labels, content fields and allowed children,
 * and the content languages. It comes from config/kusikusicms/models.php on the server.
 *
 * Usage:
 * ```ts
 * const models = useModelsStore()
 * await models.load()
 * models.definition('Page').fields
 * ```
 */
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '../../core/api/client'
import type { ModelDefinition, ModelsResponse } from '../types'

export const useModelsStore = defineStore('models', () => {
    const data = ref<ModelsResponse | null>(null)

    const defaultLanguage = computed(() => data.value?.meta.default_language ?? 'en')
    const languages = computed(() => data.value?.meta.languages ?? [defaultLanguage.value])

    /** Load the definitions once; later calls do nothing. */
    async function load(): Promise<void> {
        data.value ??= await api.get<ModelsResponse>('/models')
    }

    /** The definition of a model. Models the server does not define get the default fields. */
    function definition(name: string): ModelDefinition {
        return data.value?.data.find((model) => model.name === name)
            ?? { name, label: name, fields: data.value?.meta.default_fields ?? [], children: null }
    }

    /** The models that can be created inside an entity of the given model. */
    function childrenOf(name: string): ModelDefinition[] {
        const children = definition(name).children ?? data.value?.data.map((model) => model.name) ?? []

        return children.map(definition)
    }

    return { data, defaultLanguage, languages, load, definition, childrenOf }
})

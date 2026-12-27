<script setup lang="ts">
/**
 * A sortable, paginated table of the entities an API list returns, for example `/entities/home/children`.
 * Sorting and pagination happen in the API. Rows link to the entity in the current section (`routeName`).
 */
import { computed, ref, watch } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import { api, type Query } from '../../core/api/client'
import { errorMessage, titleOf } from '../entities'
import { useModelsStore } from '../stores/models'
import type { Entity, Page } from '../types'
import EntityStatus from './EntityStatus.vue'

const props = defineProps<{
    endpoint: string
    /** Extra parameters of the list. */
    query?: Query
    routeName: string
    empty: string
}>()

const models = useModelsStore()
const entities = ref<Entity[]>([])
const total = ref(0)
const perPage = ref(25)
const page = ref(1)
/** An API `sort` value; "-" means descending. */
const sort = ref('content:title')
const loading = ref(true)
const error = ref<string | null>(null)
let lastLoad = 0

const columns: TableColumn<Entity>[] = [
    { id: 'title', header: 'Title' },
    { id: 'model', header: 'Type' },
    { id: 'status', header: 'Status' },
    { id: 'publish_at', header: 'Publish date' },
]

/** The sortable columns and their API sort key. The status is computed, so the API cannot sort by it. */
const sortKeys = { title: 'content:title', model: 'model', publish_at: 'publish_at' }

const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

async function load(): Promise<void> {
    const current = ++lastLoad
    loading.value = true
    error.value = null

    try {
        const response = await api.get<Page<Entity>>(props.endpoint, {
            ...props.query, with_contents: 1, lang: models.defaultLanguage, sort: sort.value, page: page.value,
        })

        if (current === lastLoad) {
            entities.value = response.data
            total.value = response.meta.total
            perPage.value = response.meta.per_page
        }
    } catch (caught) {
        if (current === lastLoad) {
            error.value = errorMessage(caught)
        }
    } finally {
        if (current === lastLoad) {
            loading.value = false
        }
    }
}

function toggleSort(key: string): void {
    sort.value = sort.value === key ? `-${key}` : key
    page.value = 1
}

function sortIcon(key: string): string {
    if (sort.value === key) {
        return 'i-lucide-arrow-up'
    }

    return sort.value === `-${key}` ? 'i-lucide-arrow-down' : 'i-lucide-arrow-up-down'
}

const paginated = computed(() => total.value > perPage.value)

watch(() => props.endpoint, () => { page.value = 1 })
watch([() => props.endpoint, sort, page], () => void load(), { immediate: true })

defineExpose({ reload: load })
</script>

<template>
    <div class="space-y-4">
        <UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="error" />

        <UTable v-else :data="entities" :columns="columns" :loading="loading" :empty="loading ? 'Loading…' : empty">
            <template v-for="(key, column) in sortKeys" :key="column" #[`${column}-header`]="{ column: { columnDef } }">
                <UButton
                    color="neutral"
                    variant="ghost"
                    size="sm"
                    class="-mx-2.5"
                    :label="String(columnDef.header)"
                    :trailing-icon="sortIcon(key)"
                    @click="toggleSort(key)"
                />
            </template>

            <template #title-cell="{ row }">
                <ULink :to="{ name: routeName, params: { id: row.original.id } }" class="font-medium text-highlighted hover:underline">
                    {{ titleOf(row.original, models.defaultLanguage) }}
                </ULink>
                <p v-if="row.original.route" class="text-xs text-muted">{{ row.original.route }}</p>
            </template>
            <template #model-cell="{ row }">{{ models.definition(row.original.model).label }}</template>
            <template #status-cell="{ row }"><EntityStatus :status="row.original.status" /></template>
            <template #publish_at-cell="{ row }">
                {{ row.original.publish_at ? dates.format(new Date(row.original.publish_at)) : '—' }}
            </template>
        </UTable>

        <UPagination v-if="paginated && !error" v-model:page="page" :total="total" :items-per-page="perPage" size="sm" />
    </div>
</template>

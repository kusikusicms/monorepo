<script setup lang="ts">
/**
 * A section of the admin that browses and edits the tree under one root entity: breadcrumbs, the entity's editor
 * and the table of its children. Without an id in the URL it shows the root. The root shows both parts together;
 * other entities have an Edit and a Children tab.
 *
 * Content is this page with the root "home". Other roots (categories, menus) get their own section with
 * entityTreeRoute() (see ../entityTree.ts), and never appear in Content.
 */
import { computed, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { BreadcrumbItem } from '@nuxt/ui'
import CreateEntityModal from '../components/CreateEntityModal.vue'
import EntityEditor from '../components/EntityEditor.vue'
import EntityStatus from '../components/EntityStatus.vue'
import EntityTable from '../components/EntityTable.vue'
import { useEntityPage, type TreeRoot } from '../composables/useEntityPage'
import { may, titleOf } from '../entities'
import { useModelsStore } from '../stores/models'
import type { Entity } from '../types'

const props = defineProps<{
    id: string
    root: TreeRoot
    /** The route of this section, for links to its entities. */
    routeName: string
    title: string
    /** Shown when the root is missing: how to create it. */
    setupHint?: string
}>()

const route = useRoute()
const router = useRouter()
const models = useModelsStore()
const { state, entity, ancestors, error, load } = useEntityPage(props.root)
const table = useTemplateRef<InstanceType<typeof EntityTable>>('table')

watch(() => props.id, (id) => void load(id), { immediate: true })

const heading = computed(() => (state.value === 'ready' && entity.value ? titleOf(entity.value, models.defaultLanguage) : props.title))

const breadcrumbs = computed<BreadcrumbItem[]>(() => {
    const link = (item: Entity) => ({ label: titleOf(item, models.defaultLanguage), to: { name: props.routeName, params: { id: item.id } } })
    const items: BreadcrumbItem[] = ancestors.value.map(link)

    // Users who may not view the root still get a way back to the start of the section.
    if (entity.value && entity.value.id !== props.root.id && ancestors.value[0]?.id !== props.root.id) {
        items.unshift({ label: props.title, to: { name: props.routeName } })
    }
    if (entity.value) {
        items.push(link(entity.value))
    }

    return items
})

/** Models defined with no children have no table. */
const hasChildren = computed(() => entity.value !== null && models.definition(entity.value.model).children?.length !== 0)
/** The root is the start of the section, so it shows its editor and children together; the rest use tabs. */
const isRoot = computed(() => entity.value?.id === props.root.id)
const hasTabs = computed(() => hasChildren.value && !isRoot.value)
const tabs = [
    { label: 'Edit', value: 'edit', icon: 'i-lucide-pencil' },
    { label: 'Children', value: 'children', icon: 'i-lucide-list' },
]
/** Kept in the URL (?tab=children), so going back from a child returns to the list. */
const tab = computed({
    get: () => (route.query.tab === 'children' ? 'children' : 'edit'),
    set: (value) => void router.replace({ query: value === 'children' ? { tab: value } : {} }),
})

function onSaved(saved: Entity): void {
    entity.value = saved
    // A new slug changes the paths of the children.
    void table.value?.reload()
}

function onCreated(created: Entity): void {
    // The table is loaded again when coming back, so there is nothing to refresh here.
    void router.push({ name: props.routeName, params: { id: created.id } })
}
</script>

<template>
    <UDashboardPanel :id="routeName">
        <template #header>
            <UDashboardNavbar :title="heading">
                <template #leading>
                    <UDashboardSidebarCollapse />
                </template>
                <template #trailing>
                    <EntityStatus v-if="state === 'ready' && entity" :status="entity.status" />
                </template>
                <template #right>
                    <UButton
                        v-if="state === 'ready' && entity?.status === 'live' && entity.route"
                        :to="entity.route"
                        external
                        target="_blank"
                        label="View on site"
                        trailing-icon="i-lucide-external-link"
                        color="neutral"
                        variant="ghost"
                    />
                    <UColorModeButton />
                </template>
            </UDashboardNavbar>
            <UDashboardToolbar v-if="state === 'ready'">
                <UBreadcrumb :items="breadcrumbs" />
            </UDashboardToolbar>
        </template>

        <template #body>
            <USkeleton v-if="state === 'loading'" class="h-64 w-full" />

            <UAlert
                v-else-if="state === 'missing-root'"
                color="error"
                variant="subtle"
                icon="i-lucide-circle-alert"
                :title="`The admin requires an entity of model “${root.model}” with id “${root.id}”.`"
                :description="setupHint"
            />

            <div v-else-if="state === 'restricted-root'" class="space-y-4">
                <p class="text-muted">This is the content you have access to.</p>
                <EntityTable
                    endpoint="/entities"
                    :query="{ descendant_of: root.id }"
                    :route-name="routeName"
                    empty="There is no content you can view."
                />
            </div>

            <!-- Both parts stay mounted (v-show), so switching tabs keeps unsaved changes and the table's page. -->
            <div v-else-if="state === 'ready' && entity" :class="isRoot ? 'grid items-start gap-8 xl:grid-cols-2' : 'space-y-6'">
                <UTabs v-if="hasTabs" v-model="tab" :items="tabs" :content="false" variant="link" />

                <EntityEditor
                    v-show="!hasTabs || tab === 'edit'"
                    :key="entity.id"
                    :entity="entity"
                    :class="{ 'max-w-3xl': !isRoot }"
                    @saved="onSaved"
                />

                <section v-if="hasChildren" v-show="!hasTabs || tab === 'children'" class="min-w-0 space-y-4">
                    <div class="flex min-h-8 items-center justify-between gap-4">
                        <h2 class="font-semibold text-highlighted">Inside {{ heading }}</h2>
                        <CreateEntityModal v-if="may(entity, 'create_child')" :parent="entity" @created="onCreated" />
                    </div>
                    <EntityTable
                        ref="table"
                        :key="entity.id"
                        :endpoint="`/entities/${encodeURIComponent(entity.id)}/children`"
                        :route-name="routeName"
                        empty="Nothing here yet."
                    />
                </section>
            </div>

            <UAlert
                v-else
                color="error"
                variant="subtle"
                icon="i-lucide-circle-alert"
                :title="state === 'forbidden' ? 'You do not have permission to view this content.' : state === 'not-found' ? 'This content does not exist here.' : error"
                :actions="[{ label: `Go to ${title}`, to: { name: routeName }, color: 'neutral', variant: 'outline' }]"
            />
        </template>
    </UDashboardPanel>
</template>

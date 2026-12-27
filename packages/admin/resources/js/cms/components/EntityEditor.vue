<script setup lang="ts">
/**
 * Edits the contents (in every language) and the publication of one entity, and saves only what changed.
 *
 * Give it a `:key` with the entity id: its draft belongs to one entity. The parent page must be a route component,
 * since leaving with unsaved changes is guarded here.
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, onBeforeRouteUpdate } from 'vue-router'
import { useToast } from '@nuxt/ui/composables'
import { api } from '../../core/api/client'
import { changedContents, createDraft, editableFields, errorMessage, fieldErrors, fromLocalInput, may, toLocalInput } from '../entities'
import { useModelsStore } from '../stores/models'
import type { Entity } from '../types'

const props = defineProps<{ entity: Entity }>()
const emit = defineEmits<{ saved: [entity: Entity] }>()

const models = useModelsStore()
const toast = useToast()

const contents = computed(() => props.entity.contents_by_lang ?? {})
/** The site's languages, and any other the entity already has contents in. */
const languages = computed(() => [...new Set([...models.languages, ...Object.keys(contents.value)])])
const fields = computed(() => editableFields(models.definition(props.entity.model).fields, contents.value))

function initialState() {
    return {
        contents: createDraft(languages.value, fields.value, contents.value),
        published: props.entity.published,
        publish_at: toLocalInput(props.entity.publish_at),
        unpublish_at: toLocalInput(props.entity.unpublish_at),
    }
}

const original = ref(initialState())
const draft = reactive(initialState())
const lang = ref(models.defaultLanguage)
const saving = ref(false)
const errors = ref<Record<string, string>>({})
const error = ref<string | null>(null)

const canUpdate = computed(() => may(props.entity, 'update'))

/** The body of the PATCH request. */
const changes = computed(() => {
    const body: Record<string, unknown> = {}
    const texts = changedContents(original.value.contents, draft.contents)

    if (Object.keys(texts).length > 0) {
        body.contents = texts
    }
    if (draft.published !== original.value.published) {
        body.published = draft.published
    }
    for (const date of ['publish_at', 'unpublish_at'] as const) {
        if (draft[date] !== original.value[date]) {
            body[date] = fromLocalInput(draft[date])
        }
    }

    return body
})
const dirty = computed(() => Object.keys(changes.value).length > 0)

const languageTabs = computed(() => languages.value.map((code) => ({
    label: code.toUpperCase(),
    value: code,
    icon: hasErrors(code) ? 'i-lucide-circle-alert' : undefined,
})))

function hasErrors(code: string): boolean {
    return Object.keys(errors.value).some((field) => field.startsWith(`contents.${code}.`))
}

/** Errors that belong to no visible field, so they are not lost. */
const generalError = computed(() => {
    const shown = new Set(['published', 'publish_at', 'unpublish_at', ...languages.value.flatMap((code) => fields.value.map((field) => `contents.${code}.${field.name}`))])
    const reported = Object.keys(errors.value)

    return reported.length > 0 && reported.every((field) => shown.has(field)) ? null : error.value
})

async function save(): Promise<void> {
    if (!dirty.value || saving.value) {
        return
    }
    saving.value = true
    errors.value = {}
    error.value = null

    try {
        const query = new URLSearchParams({ include: 'contents', lang: models.defaultLanguage })
        const { data } = await api.patch<{ data: Entity }>(`/entities/${encodeURIComponent(props.entity.id)}?${query}`, changes.value)
        emit('saved', data)
        toast.add({ title: 'Saved', color: 'success', icon: 'i-lucide-check' })
    } catch (caught) {
        errors.value = fieldErrors(caught)
        error.value = errorMessage(caught)
        // Show the first language with a problem if the current one has none.
        if (!hasErrors(lang.value)) {
            lang.value = languages.value.find(hasErrors) ?? lang.value
        }
    } finally {
        saving.value = false
    }
}

// After saving, the parent passes the stored entity: start again from it.
watch(() => props.entity, () => {
    original.value = initialState()
    Object.assign(draft, initialState())
})

function confirmLeaving(): boolean {
    return !dirty.value || window.confirm('You have unsaved changes. Leave without saving?')
}

/** Closing or reloading the tab: browsers show their own message. */
function warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (dirty.value) {
        event.preventDefault()
    }
}

onBeforeRouteLeave(confirmLeaving)
onBeforeRouteUpdate((to, from) => to.params.id === from.params.id || confirmLeaving())
onMounted(() => window.addEventListener('beforeunload', warnBeforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnBeforeUnload))
</script>

<template>
    <form class="space-y-6" @submit.prevent="save">
        <UAlert v-if="generalError" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="generalError" />
        <UAlert v-if="!canUpdate" color="neutral" variant="subtle" icon="i-lucide-lock" title="You can view this content but not change it." />

        <div class="space-y-4">
            <UTabs v-if="languages.length > 1" v-model="lang" :items="languageTabs" :content="false" size="sm" />

            <p v-if="fields.length === 0" class="text-sm text-muted">This type of content has no text fields.</p>

            <UFormField
                v-for="field in fields"
                :key="`${lang}.${field.name}`"
                :label="field.label"
                :help="field.help ?? undefined"
                :error="errors[`contents.${lang}.${field.name}`]"
            >
                <UTextarea
                    v-if="field.type === 'textarea'"
                    v-model="draft.contents[lang][field.name]"
                    :name="field.name"
                    :lang="lang"
                    :disabled="!canUpdate"
                    :rows="4"
                    autoresize
                    class="w-full"
                />
                <UInput
                    v-else
                    v-model="draft.contents[lang][field.name]"
                    :name="field.name"
                    :lang="lang"
                    :disabled="!canUpdate"
                    :icon="field.type === 'slug' ? 'i-lucide-link' : undefined"
                    class="w-full"
                />
            </UFormField>
        </div>

        <USeparator />

        <div class="space-y-4">
            <UFormField :error="errors.published">
                <USwitch v-model="draft.published" :disabled="!canUpdate" label="Published" description="It is public only between the dates below." />
            </UFormField>
            <div class="grid gap-4 sm:grid-cols-2">
                <UFormField label="Publish from" :error="errors.publish_at" help="Without a date it stays a draft.">
                    <UInput v-model="draft.publish_at" name="publish_at" type="datetime-local" :disabled="!canUpdate" class="w-full" />
                </UFormField>
                <UFormField label="Until" :error="errors.unpublish_at" help="Optional.">
                    <UInput v-model="draft.unpublish_at" name="unpublish_at" type="datetime-local" :disabled="!canUpdate" class="w-full" />
                </UFormField>
            </div>
        </div>

        <div v-if="canUpdate" class="flex items-center gap-3">
            <UButton type="submit" label="Save" icon="i-lucide-save" :loading="saving" :disabled="!dirty" />
            <span v-if="dirty" class="text-sm text-muted">Unsaved changes</span>
        </div>
    </form>
</template>

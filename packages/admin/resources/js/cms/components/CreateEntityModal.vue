<script setup lang="ts">
/**
 * The "New" button of a list of children, and its dialog: asks for the type and title, and creates a draft inside
 * the parent. The rest is filled in with the editor afterwards.
 */
import { computed, ref, watch } from 'vue'
import { api } from '../../core/api/client'
import { errorMessage, fieldErrors, slugify } from '../entities'
import { useModelsStore } from '../stores/models'
import type { Entity } from '../types'

const props = defineProps<{ parent: Entity }>()
const emit = defineEmits<{ created: [entity: Entity] }>()

const models = useModelsStore()
const open = ref(false)
const model = ref('')
const title = ref('')
const slug = ref('')
/** The slug follows the title until the user writes their own. */
const slugEdited = ref(false)
const saving = ref(false)
const errors = ref<Record<string, string>>({})
const error = ref<string | null>(null)

const choices = computed(() => models.childrenOf(props.parent.model))
const fields = computed(() => models.definition(model.value).fields)
const hasTitle = computed(() => fields.value.some((field) => field.name === 'title'))
const slugField = computed(() => fields.value.find((field) => field.type === 'slug')?.name)
const lang = computed(() => models.defaultLanguage)
const slugError = computed(() => errors.value[`contents.${lang.value}.${slugField.value}`])
const titleError = computed(() => errors.value[`contents.${lang.value}.title`])

watch(open, () => {
    model.value = choices.value[0]?.name ?? ''
    title.value = ''
    slug.value = ''
    slugEdited.value = false
    errors.value = {}
    error.value = null
})
watch(title, (text) => {
    if (!slugEdited.value) {
        slug.value = slugify(text)
    }
})

async function create(): Promise<void> {
    if (saving.value) {
        return
    }
    saving.value = true
    errors.value = {}
    error.value = null

    const texts = {
        ...(hasTitle.value && { title: title.value }),
        ...(slugField.value && { [slugField.value]: slug.value }),
    }

    try {
        const { data } = await api.post<{ data: Entity }>('/entities', {
            model: model.value,
            parent_entity_id: props.parent.id,
            published: false,
            ...(Object.keys(texts).length > 0 && { contents: { [lang.value]: texts } }),
        })
        open.value = false
        emit('created', data)
    } catch (caught) {
        errors.value = fieldErrors(caught)
        error.value = errorMessage(caught)
    } finally {
        saving.value = false
    }
}
</script>

<template>
    <UModal v-if="choices.length > 0" v-model:open="open" title="New content" description="It is created as a draft.">
        <UButton label="New" icon="i-lucide-plus" size="sm" />

        <template #body>
            <form id="create-entity" class="space-y-4" @submit.prevent="create">
                <UAlert v-if="error && !slugError && !titleError" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="error" />

                <UFormField label="Type" :error="errors.model">
                    <USelect v-model="model" :items="choices" value-key="name" label-key="label" class="w-full" />
                </UFormField>
                <UFormField v-if="hasTitle" label="Title" required :error="titleError">
                    <UInput v-model="title" name="new-title" required autofocus class="w-full" />
                </UFormField>
                <UFormField v-if="slugField" label="Slug" help="The last part of its URL." :error="slugError">
                    <UInput v-model="slug" name="new-slug" icon="i-lucide-link" class="w-full" @input="slugEdited = true" />
                </UFormField>
            </form>
        </template>

        <template #footer>
            <UButton type="submit" form="create-entity" label="Create draft" :loading="saving" />
            <UButton color="neutral" variant="ghost" label="Cancel" @click="open = false" />
        </template>
    </UModal>
</template>

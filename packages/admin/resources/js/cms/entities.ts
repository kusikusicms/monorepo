/** Pure helpers for showing and editing entities. */
import { ApiError } from '../core/api/client'
import type { ContentsByLang, Entity, FieldDefinition } from './types'

/** Text of every editable field, by language: `{ en: { title: '', slug: '' } }`. */
export type Draft = Record<string, Record<string, string>>

/** The title in the given language, or in any other, or the id. */
export function titleOf(entity: Entity, lang: string): string {
    const byLang = entity.contents_by_lang ?? {}
    const titles = [entity.contents?.title, byLang[lang]?.title, ...Object.values(byLang).map((contents) => contents.title)]

    return titles.find((title) => title) ?? entity.id
}

/**
 * The defined fields plus the ones the entity has stored without a definition, so nothing becomes uneditable
 * when the config changes. Those are shown as text areas because their length is unknown.
 */
export function editableFields(defined: FieldDefinition[], contents: ContentsByLang): FieldDefinition[] {
    const known = new Set(defined.map((field) => field.name))
    const stored = new Set(Object.values(contents).flatMap((fields) => Object.keys(fields)))

    return [
        ...defined,
        ...[...stored].filter((name) => !known.has(name)).map((name) => ({ name, type: 'textarea', label: name, help: null })),
    ]
}

/** A draft with every language and field present, so inputs always have a value to bind to. */
export function createDraft(languages: string[], fields: FieldDefinition[], contents: ContentsByLang): Draft {
    return Object.fromEntries(languages.map((lang) => [
        lang,
        Object.fromEntries(fields.map(({ name }) => [name, contents[lang]?.[name] ?? ''])),
    ]))
}

/** Only the texts that differ, so saving does not overwrite fields somebody else changed meanwhile. */
export function changedContents(original: Draft, draft: Draft): Draft {
    const changes: Draft = {}

    for (const [lang, fields] of Object.entries(draft)) {
        const changed = Object.entries(fields).filter(([name, text]) => text !== (original[lang]?.[name] ?? ''))

        if (changed.length > 0) {
            changes[lang] = Object.fromEntries(changed)
        }
    }

    return changes
}

/** An API date as the value of a `datetime-local` input, in the browser's time zone ("" for null). */
export function toLocalInput(date: string | null): string {
    if (!date) {
        return ''
    }
    const value = new Date(date)
    const pad = (part: number) => String(part).padStart(2, '0')

    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`
}

/** The opposite of toLocalInput(): an ISO date in UTC, or null when empty. */
export function fromLocalInput(value: string): string | null {
    return value ? new Date(value).toISOString() : null
}

/** "Crème brûlée!" → "creme-brulee" */
export function slugify(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
}

/** Whether an ability is granted. Without acl's flags the answer is unknown, so let the API decide. */
export function may(entity: Entity, action: keyof NonNullable<Entity['can']>): boolean {
    return entity.can?.[action] ?? true
}

/** First message of each failed field, by the name the API uses, e.g. `contents.en.slug`. */
export function fieldErrors(error: unknown): Record<string, string> {
    return error instanceof ApiError
        ? Object.fromEntries(Object.entries(error.errors).map(([field, messages]) => [field, messages[0] ?? error.message]))
        : {}
}

export function errorMessage(error: unknown): string {
    return error instanceof ApiError ? error.message : 'Unexpected error, please try again.'
}

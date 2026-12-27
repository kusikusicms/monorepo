import { describe, expect, it } from 'vitest'
import { ApiError } from '../core/api/client'
import { changedContents, createDraft, editableFields, fieldErrors, fromLocalInput, may, slugify, titleOf, toLocalInput } from './entities'
import type { Entity, FieldDefinition } from './types'

const entity: Entity = {
    id: 'about', model: 'Page', parent_entity_id: 'home', published: true, publish_at: null, unpublish_at: null, status: 'live',
}
const title: FieldDefinition = { name: 'title', type: 'text', label: 'Title', help: null }

describe('titleOf', () => {
    it('falls back to another language and then to the id', () => {
        expect(titleOf({ ...entity, contents: { title: 'About' } }, 'en')).toBe('About')
        expect(titleOf({ ...entity, contents_by_lang: { es: { title: 'Nosotros' }, en: { title: '' } } }, 'en')).toBe('Nosotros')
        expect(titleOf(entity, 'en')).toBe('about')
    })
})

describe('drafts', () => {
    it('keeps stored fields that have no definition', () => {
        expect(editableFields([title], { en: { title: 'A', legacy: 'x' }, es: { legacy: 'y' } }).map((f) => [f.name, f.type]))
            .toEqual([['title', 'text'], ['legacy', 'textarea']])
    })

    it('sends only the changed texts, including emptied ones', () => {
        const contents = { en: { title: 'About', body: 'Text' } }
        const fields = editableFields([title], contents)
        const original = createDraft(['en', 'es'], fields, contents)
        const draft = createDraft(['en', 'es'], fields, contents)

        expect(changedContents(original, draft)).toEqual({})

        draft.en.body = ''
        draft.es.title = 'Nosotros'

        expect(changedContents(original, draft)).toEqual({ en: { body: '' }, es: { title: 'Nosotros' } })
    })
})

describe('dates', () => {
    it('round-trips an API date through the local input', () => {
        expect(fromLocalInput(toLocalInput('2026-03-05T14:30:00.000000Z'))).toBe('2026-03-05T14:30:00.000Z')
        expect(toLocalInput(null)).toBe('')
        expect(fromLocalInput('')).toBeNull()
    })
})

describe('slugify', () => {
    it('removes accents and symbols', () => {
        expect(slugify('  ¡Crème brûlée & más! ')).toBe('creme-brulee-mas')
    })
})

describe('may', () => {
    it('lets the API decide when there are no flags', () => {
        expect(may(entity, 'update')).toBe(true)
        expect(may({ ...entity, can: { view: true, update: false, delete: false, create_child: false } }, 'update')).toBe(false)
    })
})

describe('fieldErrors', () => {
    it('takes the first message of each field', () => {
        expect(fieldErrors(new ApiError(409, 'conflict', 'Taken', { 'contents.en.slug': ['Taken'] }))).toEqual({ 'contents.en.slug': 'Taken' })
        expect(fieldErrors(new Error('x'))).toEqual({})
    })
})

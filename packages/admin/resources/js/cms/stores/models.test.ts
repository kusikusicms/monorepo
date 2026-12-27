import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useModelsStore } from './models'

const field = { name: 'title', type: 'text', label: 'Title', help: null }

describe('models store', () => {
    beforeEach(() => {
        setActivePinia(createPinia())
        useModelsStore().data = {
            data: [
                { name: 'Home', label: 'Home', fields: [], children: ['Page', 'Widget'] },
                { name: 'Page', label: 'Web page', fields: [field], children: [] },
            ],
            meta: { languages: ['en', 'es'], default_language: 'en', default_fields: [field] },
        }
    })

    it('gives models without a definition the default fields', () => {
        expect(useModelsStore().definition('Other')).toEqual({ name: 'Other', label: 'Other', fields: [field], children: null })
    })

    it('lists the models allowed inside another', () => {
        const names = (model: string) => useModelsStore().childrenOf(model).map((item) => item.name)

        expect(names('Home')).toEqual(['Page', 'Widget'])
        expect(names('Page')).toEqual([])
        expect(names('Other')).toEqual(['Home', 'Page'])
    })
})

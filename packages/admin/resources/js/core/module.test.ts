import { describe, expect, it } from 'vitest'
import { mergeModules } from './module'

describe('mergeModules', () => {
    it('joins routes and navigation in the order of the modules', () => {
        const page = { template: '<div />' }
        const merged = mergeModules([
            { routes: [{ path: '', component: page }], navigation: [{ label: 'Home' }] },
            { routes: [{ path: 'books', component: page }], navigation: [{ label: 'Books' }] },
        ])

        expect(merged.routes.map((route) => route.path)).toEqual(['', 'books'])
        expect(merged.navigation.map((item) => item.label)).toEqual(['Home', 'Books'])
    })

    it('accepts modules without routes or navigation', () => {
        expect(mergeModules([{}, { navigation: [{ label: 'Books' }] }])).toEqual({
            routes: [],
            navigation: [{ label: 'Books' }],
        })
    })
})

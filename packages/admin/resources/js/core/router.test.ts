import { describe, expect, it } from 'vitest'
import { safeRedirect } from './router'

describe('safeRedirect', () => {
    it('keeps paths inside the admin', () => {
        expect(safeRedirect('/entities/home?tab=contents')).toBe('/entities/home?tab=contents')
    })

    it('rejects other sites, protocol-relative URLs and non-strings', () => {
        expect(safeRedirect('https://evil.example')).toBe('/')
        expect(safeRedirect('//evil.example')).toBe('/')
        expect(safeRedirect(['/a'])).toBe('/')
        expect(safeRedirect(undefined)).toBe('/')
    })
})

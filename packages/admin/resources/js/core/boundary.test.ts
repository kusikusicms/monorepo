/**
 * Keeps the core reusable: nothing in core/ may import a file outside it (the CMS screens, the entry
 * file, images). Anything specific to one admin must be passed to createAdminApp() instead.
 */
import { describe, expect, it } from 'vitest'

const sources = import.meta.glob<string>('./**/*.{ts,vue}', { query: '?raw', import: 'default', eager: true })

/** Project files imported by a source, as paths relative to core/ (packages from npm are ignored). */
function projectImports(file: string, source: string): string[] {
    const specifiers = [...source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\bsrc=)['"]([^'"]+)['"]/g)].map((match) => match[1])

    return specifiers.flatMap((specifier) => {
        if (specifier.startsWith('@/')) {
            // "@" is resources/js, the parent of core/.
            return [specifier.startsWith('@/core/') ? specifier.slice('@/core/'.length) : `../${specifier.slice(2)}`]
        }

        if (!specifier.startsWith('.')) {
            return []
        }

        const path: string[] = []
        for (const part of [...file.split('/').slice(0, -1), ...specifier.split('/')]) {
            if (part === '..' && path.length > 0 && path[path.length - 1] !== '..') {
                path.pop()
            } else if (part !== '.') {
                path.push(part)
            }
        }

        return [path.join('/')]
    })
}

describe('core boundary', () => {
    it('detects imports that leave core/', () => {
        const source = `import a from '../../cms'\nconst b = () => import('@/cms/views/B.vue')\nimport c from '../config'\nimport { ref } from 'vue'`

        expect(projectImports('./views/X.vue', source)).toEqual(['../cms', '../cms/views/B.vue', 'config'])
    })

    it('core/ imports nothing outside itself', () => {
        const files = Object.entries(sources).filter(([file]) => !file.endsWith('.test.ts'))
        const violations = files.flatMap(([file, source]) =>
            projectImports(file, source)
                .filter((path) => path.startsWith('..'))
                .map((path) => `${file} imports ${path}`),
        )

        expect(files.length).toBeGreaterThan(0)
        expect(violations).toEqual([])
    })
})

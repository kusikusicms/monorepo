import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useEntityPage } from './useEntityPage'

const root = { id: 'home', model: 'Home' }
const models = { data: [], meta: { languages: ['en'], default_language: 'en', default_fields: [] } }

function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function entity(id: string, parent: string | null, model = 'Page') {
    return { id, model, parent_entity_id: parent }
}

/** Answers each API path from the map; anything else is a 404. */
function respond(responses: Record<string, () => Response | Promise<Response>>) {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
        const path = url.replace('/api/v1', '').split('?')[0]

        return path === '/models' ? json(200, models) : (responses[path]?.() ?? json(404, { message: 'Not found.', code: 'not_found' }))
    }))
}

const forbidden = () => json(403, { message: 'This action is unauthorized.', code: 'forbidden' })

describe('useEntityPage', () => {
    beforeEach(() => setActivePinia(createPinia()))

    it('shows the root', async () => {
        respond({ '/entities/home': () => json(200, { data: entity('home', null, 'Home') }) })
        const page = useEntityPage(root)
        await page.load('home')

        expect(page.state.value).toBe('ready')
        expect(page.ancestors.value).toEqual([])
    })

    it('reports a root that does not exist or has another model', async () => {
        const page = useEntityPage(root)

        respond({})
        await page.load('home')
        expect(page.state.value).toBe('missing-root')

        respond({ '/entities/home': () => json(200, { data: entity('home', null, 'Page') }) })
        await page.load('home')
        expect(page.state.value).toBe('missing-root')
    })

    it('does not call a root the user may not view missing', async () => {
        respond({ '/entities/home': forbidden, '/entities/secret': forbidden })
        const page = useEntityPage(root)

        await page.load('home')
        expect(page.state.value).toBe('restricted-root')

        await page.load('secret')
        expect(page.state.value).toBe('forbidden')
    })

    it('orders the ancestors from the root down', async () => {
        respond({
            '/entities/post': () => json(200, { data: entity('post', 'blog') }),
            '/entities/post/ancestors': () => json(200, { data: [entity('blog', 'home'), entity('home', null, 'Home')] }),
        })
        const page = useEntityPage(root)
        await page.load('post')

        expect(page.state.value).toBe('ready')
        expect(page.ancestors.value.map((item) => item.id)).toEqual(['home', 'blog'])
    })

    it('hides entities of other trees, unless the top is not visible', async () => {
        respond({
            '/entities/categories': () => json(200, { data: entity('categories', null) }),
            '/entities/news': () => json(200, { data: entity('news', 'categories') }),
            '/entities/news/ancestors': () => json(200, { data: [entity('categories', null)] }),
            '/entities/post': () => json(200, { data: entity('post', 'blog') }),
            '/entities/post/ancestors': () => json(200, { data: [entity('blog', 'home')] }),
        })
        const page = useEntityPage(root)

        await page.load('categories')
        expect(page.state.value).toBe('not-found')
        await page.load('news')
        expect(page.state.value).toBe('not-found')
        await page.load('post')
        expect(page.state.value).toBe('ready')
    })

    it('ignores a slow response of a page the user left', async () => {
        let finish: (response: Response) => void = () => {}
        respond({
            '/entities/slow': () => new Promise<Response>((resolve) => { finish = resolve }),
            '/entities/home': () => json(200, { data: entity('home', null, 'Home') }),
        })
        const page = useEntityPage(root)
        const slow = page.load('slow')
        await vi.waitFor(() => expect(vi.mocked(fetch).mock.calls.some(([url]) => String(url).includes('slow'))).toBe(true))
        await page.load('home')
        finish(json(200, { data: entity('slow', null) }))
        await slow

        expect(page.entity.value?.id).toBe('home')
        expect(page.state.value).toBe('ready')
    })
})

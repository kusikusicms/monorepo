/**
 * What the connected API offers, from `GET /capabilities`: the API version, the auth modes and the
 * KusikusiCMS packages installed on the server (api, acl, routes, ...) with their features.
 *
 * Screens use it to show only what the server supports, e.g. the access management screens only
 * when `has('acl')` is true.
 *
 * Usage:
 * ```ts
 * const capabilities = useCapabilitiesStore()
 * await capabilities.load()
 * capabilities.has('routes')
 * ```
 */
import { ref } from 'vue'
import { defineStore } from 'pinia'
import { api } from '../api/client'

export interface PackageCapability {
    name: string
    version: string
    features: string[]
}

export interface Capabilities {
    api: { version: string; auth: { modes: string[]; csrf_cookie_url?: string } }
    packages: PackageCapability[]
}

export const useCapabilitiesStore = defineStore('capabilities', () => {
    /** The capabilities, or null until loaded. */
    const data = ref<Capabilities | null>(null)

    /**
     * Load the capabilities once; later calls return the loaded data. Pass `force` to reload.
     */
    async function load(force = false): Promise<Capabilities> {
        if (data.value && !force) {
            return data.value
        }
        const response = await api.get<{ data: Capabilities }>('/capabilities')
        data.value = response.data

        return response.data
    }

    /** Whether a package (e.g. "acl") is installed on the server. False until loaded. */
    function has(name: string): boolean {
        return data.value?.packages.some((item) => item.name === name) ?? false
    }

    return { data, load, has }
})

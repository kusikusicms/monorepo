/**
 * Authentication state of the admin: who is signed in, and the actions to sign in and out.
 *
 * Sign-in uses Sanctum's SPA cookie session against kusikusicms/api:
 * 1. `GET /sanctum/csrf-cookie` sets the XSRF-TOKEN cookie;
 * 2. `POST /auth/session` checks the credentials and starts the session cookie;
 * 3. later requests are authenticated by that cookie (see api/client.ts).
 *
 * Usage in a component:
 * ```ts
 * const auth = useAuthStore()
 * await auth.login({ email, password, remember: true })
 * auth.user?.name
 * ```
 */
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api, ApiError, refreshCsrfCookie } from '../api/client'
import { resetAllStores } from './reset'

/** The signed-in user, as returned by the API's UserResource. */
export interface User {
    id: number | string
    name: string | null
    email: string | null
}

export interface Credentials {
    email: string
    password: string
    remember?: boolean
}

export const useAuthStore = defineStore('auth', () => {
    /** The signed-in user, or null when signed out. */
    const user = ref<User | null>(null)
    /** Whether `GET /me` has run once, so the router knows the session state is known. */
    const checked = ref(false)

    const isAuthenticated = computed(() => user.value !== null)

    /**
     * Load the current user from the session cookie. A 401 means "not signed in" and is not an
     * error; any other failure (API down, network) also leaves the admin signed out.
     */
    async function fetchMe(): Promise<User | null> {
        try {
            const response = await api.get<{ data: User }>('/me', undefined, { ignoreUnauthorized: true })
            user.value = response.data
        } catch (error) {
            user.value = null
            if (!(error instanceof ApiError)) {
                throw error
            }
        } finally {
            checked.value = true
        }

        return user.value
    }

    /**
     * Sign in with email and password.
     *
     * @throws {ApiError} e.g. 422 "invalid_credentials" or "validation_failed", 429 when throttled,
     *   422 "stateful_required" when the admin domain is not in SANCTUM_STATEFUL_DOMAINS.
     */
    async function login(credentials: Credentials): Promise<User> {
        await refreshCsrfCookie()
        const response = await api.post<{ data: User }>('/auth/session', credentials)
        user.value = response.data
        checked.value = true

        return response.data
    }

    /**
     * Sign out: end the session on the server, then clear every store so no data of this user stays
     * in memory. The local state is cleared even if the request fails (e.g. the session already expired).
     */
    async function logout(): Promise<void> {
        try {
            await api.post('/auth/logout')
        } catch (error) {
            if (!(error instanceof ApiError)) {
                throw error
            }
        } finally {
            resetAllStores()
            checked.value = true
        }
    }

    /**
     * Forget the user locally without calling the API. Used when any request returns 401, since the
     * session is already gone on the server.
     */
    function clear(): void {
        resetAllStores()
        checked.value = true
    }

    return { user, checked, isAuthenticated, fetchMe, login, logout, clear }
})

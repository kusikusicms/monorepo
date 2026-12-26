<script setup lang="ts">
/**
 * Sign-in page. Uses Nuxt UI's UAuthForm and the auth store; API errors (wrong credentials,
 * too many attempts, misconfigured Sanctum domains) are shown with the message from the API.
 */
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { AuthFormField, FormSubmitEvent } from '@nuxt/ui'
import { ApiError } from '../api/client'
import { getConfig } from '../config'
import { useAdminUi } from '../module'
import { safeRedirect } from '../router'
import { useAuthStore } from '../stores/auth'

interface LoginForm {
    email: string
    password: string
    remember: boolean
}

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const { appName } = getConfig()
const { logo } = useAdminUi()

const loading = ref(false)
const error = ref<string | null>(null)

const fields: AuthFormField[] = [
    { name: 'email', type: 'email', label: 'Email', placeholder: 'you@example.com', required: true },
    { name: 'password', type: 'password', label: 'Password', required: true },
    { name: 'remember', type: 'checkbox', label: 'Remember me' },
]

/** Sign in, then go to the page the user wanted (the `redirect` query) or the dashboard. */
async function onSubmit(event: FormSubmitEvent<LoginForm>): Promise<void> {
    loading.value = true
    error.value = null

    try {
        await auth.login({ ...event.data, remember: Boolean(event.data.remember) })
        await router.replace(safeRedirect(route.query.redirect))
    } catch (caught) {
        // The API's message is already human readable ("These credentials do not match our records.").
        error.value = caught instanceof ApiError ? caught.message : 'Unexpected error, please try again.'
    } finally {
        loading.value = false
    }
}
</script>

<template>
    <div class="flex min-h-screen items-center justify-center bg-elevated/50 p-4">
        <UPageCard class="w-full max-w-sm">
            <img v-if="logo" :src="logo" class="w-24 mx-auto -mt-6" alt="" >
            <UAuthForm
                :title="appName"
                description="Sign in to manage your content"
                :fields="fields"
                :loading="loading"
                :submit="{ label: 'Sign in', block: true }"
                @submit="onSubmit"
            >
                <template #validation>
                    <UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="error" />
                </template>
            </UAuthForm>
        </UPageCard>
    </div>
</template>

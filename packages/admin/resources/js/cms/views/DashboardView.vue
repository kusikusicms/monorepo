<script setup lang="ts">
/**
 * Home page of the admin. For now it greets the user and lists what the connected API offers
 * (GET /capabilities), which also confirms the SPA can reach the API with the session cookie.
 */
import { onMounted, ref } from 'vue'
import { ApiError } from '../../core/api/client'
import { useAuthStore } from '../../core/stores/auth'
import { useCapabilitiesStore } from '../../core/stores/capabilities'

const auth = useAuthStore()
const capabilities = useCapabilitiesStore()
const error = ref<string | null>(null)

onMounted(async () => {
    try {
        await capabilities.load()
    } catch (caught) {
        error.value = caught instanceof ApiError ? caught.message : 'Could not reach the API.'
    }
})
</script>

<template>
    <UDashboardPanel id="dashboard">
        <template #header>
            <UDashboardNavbar title="Dashboard">
                <template #leading>
                    <UDashboardSidebarCollapse />
                </template>
                <template #right>
                    <UColorModeButton />
                </template>
            </UDashboardNavbar>
        </template>

        <template #body>
            <div class="space-y-6">
                <div>
                    <h2 class="text-lg font-semibold text-highlighted">Welcome, {{ auth.user?.name ?? auth.user?.email }}</h2>
                    <ULink :to="{ name: 'content' }" class="text-primary">Manage the content of your site</ULink>
                </div>

                <UAlert v-if="error" color="error" variant="subtle" icon="i-lucide-circle-alert" :title="error" />

                <UPageCard
                    v-else-if="capabilities.data"
                    title="Connected API"
                    :description="`Version ${capabilities.data.api.version} · auth: ${capabilities.data.api.auth.modes.join(', ')}`"
                    icon="i-lucide-plug"
                >
                    <ul class="divide-y divide-default">
                        <li
                            v-for="item in capabilities.data.packages"
                            :key="item.name"
                            class="flex items-center justify-between gap-4 py-2"
                        >
                            <span class="font-medium">{{ item.name }}</span>
                            <div class="flex flex-wrap justify-end gap-1">
                                <UBadge color="neutral" variant="subtle">{{ item.version }}</UBadge>
                                <UBadge v-for="feature in item.features" :key="feature" variant="outline">{{ feature }}</UBadge>
                            </div>
                        </li>
                    </ul>
                </UPageCard>

                <USkeleton v-else class="h-32 w-full" />
            </div>
        </template>
    </UDashboardPanel>
</template>

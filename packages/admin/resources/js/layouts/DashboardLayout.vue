<script setup lang="ts">
/**
 * Layout of every signed-in page: a collapsible sidebar with the main navigation and the user menu,
 * and the page (<RouterView>) on the right. Pages render their own UDashboardPanel, so each one
 * controls its navbar title and toolbar.
 *
 * Navigation entries for features that are not built yet are shown disabled, so the structure of
 * the admin is visible from the start.
 */
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { DropdownMenuItem, NavigationMenuItem } from '@nuxt/ui'
import { getConfig } from '../config'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const { appName } = getConfig()

const navigation: NavigationMenuItem[] = [
    { label: 'Dashboard', icon: 'i-lucide-house', to: { name: 'dashboard' } },
    { label: 'Content', icon: 'i-lucide-folder-tree', disabled: true },
    { label: 'Media', icon: 'i-lucide-image', disabled: true },
    { label: 'Access', icon: 'i-lucide-shield', disabled: true },
]

/** Sign out, then show the login page. */
async function signOut(): Promise<void> {
    await auth.logout()
    await router.replace({ name: 'login' })
}

const userMenu = computed<DropdownMenuItem[][]>(() => [
    [{ type: 'label', label: auth.user?.email ?? '' }],
    [{ label: 'Sign out', icon: 'i-lucide-log-out', onSelect: () => void signOut() }],
])
</script>

<template>
    <UDashboardGroup>
        <UDashboardSidebar collapsible resizable>
            <template #header="{ collapsed }">
                <div class="flex items-center gap-2 font-semibold truncate">
                    <UIcon name="i-lucide-layout-dashboard" class="size-5 shrink-0 text-primary" />
                    <span v-if="!collapsed" class="truncate">{{ appName }}</span>
                </div>
            </template>

            <template #default="{ collapsed }">
                <UNavigationMenu :items="navigation" :collapsed="collapsed" orientation="vertical" />
            </template>

            <template #footer="{ collapsed }">
                <UDropdownMenu :items="userMenu" :content="{ align: 'start', side: 'top' }" class="w-full">
                    <UButton
                        :label="collapsed ? undefined : (auth.user?.name ?? auth.user?.email ?? '')"
                        icon="i-lucide-circle-user"
                        color="neutral"
                        variant="ghost"
                        block
                        :square="collapsed"
                        class="justify-start"
                    />
                </UDropdownMenu>
            </template>
        </UDashboardSidebar>

        <RouterView />
    </UDashboardGroup>
</template>

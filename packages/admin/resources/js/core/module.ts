/**
 * The contract between the admin core and the screens built on it.
 *
 * The core knows how to sign in, talk to the API and draw the layout, but not which pages exist. Those
 * come from modules: the generic CMS is one (../cms), and a specialized admin can combine it with its own
 * or replace it. Modules are combined at build time by the entry file (../app.ts).
 */
import { inject, type InjectionKey } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import type { NavigationMenuItem } from '@nuxt/ui'

/** A set of screens and the menu entries that lead to them. */
export interface AdminModule {
    /**
     * Pages rendered inside the dashboard layout. Use paths without a leading slash ("books/:id"); the
     * path "" is the home page, which one of the modules must provide. Pages are private unless
     * `meta.public` is set.
     */
    routes?: RouteRecordRaw[]
    /** Sidebar entries, shown in the order the modules are listed. */
    navigation?: NavigationMenuItem[]
}

/** What the core components need to know about the admin they are part of. */
export interface AdminUi {
    navigation: NavigationMenuItem[]
    /** URL of the image shown above the login form. */
    logo?: string
}

/** Provided by createAdminApp(); read it with useAdminUi(). */
export const adminUiKey: InjectionKey<AdminUi> = Symbol('kusikusi-admin-ui')

/** Join the routes and menu entries of several modules, keeping the modules' order. */
export function mergeModules(modules: AdminModule[]): Required<AdminModule> {
    return {
        routes: modules.flatMap((module) => module.routes ?? []),
        navigation: modules.flatMap((module) => module.navigation ?? []),
    }
}

/** Menu and branding of the running admin, for core components. */
export function useAdminUi(): AdminUi {
    return inject(adminUiKey, { navigation: [] })
}

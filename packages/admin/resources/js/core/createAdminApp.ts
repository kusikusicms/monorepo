/**
 * Builds an admin application from the core and a list of modules, without mounting it.
 *
 * Usage, in an entry file:
 *
 *     createAdminApp({ modules: [cmsModule], logo }).mount('#app')
 *
 * It installs Pinia (the state layer, stores in ./stores), the router (./router.ts), which also guards
 * pages behind the login, and Nuxt UI, the component library.
 */
import { createApp, type App as VueApp } from 'vue'
import { createPinia } from 'pinia'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'
import { adminUiKey, mergeModules, type AdminModule } from './module'
import { createAdminRouter } from './router'
import { resetPlugin } from './stores/reset'

export interface AdminAppOptions {
    /** The screens of this admin. Their order is the order of the menu. */
    modules: AdminModule[]
    /** URL of the image shown above the login form; import the file to get it. */
    logo?: string
}

export function createAdminApp({ modules, logo }: AdminAppOptions): VueApp {
    const { routes, navigation } = mergeModules(modules)
    const app = createApp(App)
    const pinia = createPinia()

    // Gives every store a $reset(), so logging out can clear all user data (see stores/reset.ts).
    pinia.use(resetPlugin)

    app.provide(adminUiKey, { navigation, logo })

    // Pinia goes first: the router's guard uses the auth store.
    app.use(pinia)
    app.use(createAdminRouter(routes))
    app.use(ui)

    return app
}

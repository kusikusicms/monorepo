/**
 * Entry point of the KusikusiCMS admin SPA.
 *
 * The Laravel Blade shell (resources/views/app.blade.php) renders <div id="app"> and the runtime
 * configuration (window.KusikusiAdmin), then loads this file. Here we create the Vue app and install:
 * - Pinia, the state layer (stores in ./core/stores),
 * - the router (./core/router.ts), which also guards pages behind the login,
 * - Nuxt UI, the component library.
 */
import '../css/app.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ui from '@nuxt/ui/vue-plugin'
import App from './core/App.vue'
import { createAdminRouter } from './core/router'
import { resetPlugin } from './core/stores/reset'

const app = createApp(App)
const pinia = createPinia()

// Gives every store a $reset(), so logging out can clear all user data (see core/stores/reset.ts).
pinia.use(resetPlugin)

// Pinia goes first: the router's guard uses the auth store.
app.use(pinia)
app.use(createAdminRouter())
app.use(ui)

app.mount('#app')

/**
 * Entry point of the KusikusiCMS admin SPA.
 *
 * The Laravel Blade shell (resources/views/app.blade.php) renders <div id="app"> and the runtime
 * configuration (window.KusikusiAdmin), then loads this file. Here we create the Vue app and install:
 * - Pinia, the state layer (stores in ./stores),
 * - the router (./router.ts), which also guards pages behind the login,
 * - Nuxt UI, the component library.
 */
import '../css/app.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'
import { createAdminRouter } from './router'

const app = createApp(App)

app.use(createPinia())
app.use(createAdminRouter())
app.use(ui)

app.mount('#app')

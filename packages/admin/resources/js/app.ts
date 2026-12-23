/**
 * Entry point of the KusikusiCMS admin SPA.
 *
 * The Laravel Blade shell (resources/views/app.blade.php) renders <div id="app"> and the runtime
 * configuration (window.KusikusiAdmin), then loads this file. It only assembles the generic admin: the
 * shared core (./core) plus the CMS screens (./cms). A specialized admin has its own entry file with
 * its own modules and logo.
 */
import '../css/app.css'

import logo from '../images/kusikusi_icon.svg'
import { cmsModule } from './cms'
import { createAdminApp } from './core/createAdminApp'

createAdminApp({ modules: [cmsModule], logo }).mount('#app')

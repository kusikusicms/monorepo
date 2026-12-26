/**
 * Build configuration of the admin SPA.
 *
 * The SPA is built into `public/build` inside this package. That folder is committed and ships
 * with the Composer package, so applications never need Node: they publish it to
 * `public/vendor/kusikusicms-admin` with `php artisan vendor:publish --tag=kusikusicms-admin-assets`.
 *
 * `laravel-vite-plugin` writes the Vite manifest Laravel reads to print the hashed asset URLs, and,
 * while `npm run dev` runs, the `public/hot` file. The Blade shell checks that hot file (inside the
 * package, so it works through the sandbox's symlinked path repository) to load assets from the dev
 * server with hot module replacement instead of the published build.
 */
import { fileURLToPath, URL } from 'node:url'
// vitest/config re-exports Vite's defineConfig with the `test` key typed.
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import laravel from 'laravel-vite-plugin'
import ui from '@nuxt/ui/vite'

export default defineConfig({
    plugins: [
        // Not for unit tests: they need neither the manifest nor the hot file, and the plugin refuses to
        // run outside a build when CI is set ("You should not run the Vite HMR server in CI"). Vitest sets
        // VITEST before loading this file.
        !process.env.VITEST && laravel({
            input: ['resources/js/app.ts'],
            publicDirectory: 'public',
            buildDirectory: 'build',
            hotFile: 'public/hot',
            // The shell is a Blade view; a full reload on PHP/Blade changes is enough.
            refresh: ['resources/views/**', 'routes/**', 'src/**'],
        }),
        vue({
            template: {
                // Let laravel-vite-plugin rewrite asset URLs in templates (dev server or build base).
                transformAssetUrls: { base: null, includeAbsolute: false },
            },
        }),
        // Nuxt UI: auto-imports its components (UButton, UForm, ...), registers the Tailwind v4 plugin
        // and generates the theme. `router: true` makes links use vue-router.
        ui({
            router: true,
            // Bundle every icon used in the sources (from @iconify-json/lucide) into the build. Without
            // this, Iconify downloads missing icons at runtime from api.iconify.design: a third-party
            // request from the admin, which also breaks offline or behind strict CSPs.
            icon: {
                clientBundle: { scan: true },
            },
            ui: {
                // Palettes defined in resources/css/app.css (shade 500 in light, 400 in dark).
                colors: {
                    primary: 'brand-blue',
                    secondary: 'brand-orange',
                    success: 'brand-green',
                    info: 'brand-blue',
                    warning: 'brand-amber',
                    error: 'brand-red',
                    neutral: 'brand-slate',
                },
            },
        }),
    ],
    experimental: {
        // The build is made in public/build but served from wherever the app publishes it
        // (public/vendor/kusikusicms-admin, possibly behind ASSET_URL or a CDN). laravel-vite-plugin sets
        // the base to /build/, which would make Vite preload lazy chunks from /build/assets/... (404).
        // Relative URLs resolve against the importing file, so they work from any published location.
        renderBuiltUrl: () => ({ relative: true }),
    },
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./resources/js', import.meta.url)),
        },
    },
    test: {
        environment: 'jsdom',
        include: ['resources/js/**/*.test.ts'],
    },
})

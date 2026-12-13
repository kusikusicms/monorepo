/**
 * Runtime configuration of the admin SPA.
 *
 * The SPA is built once and shipped prebuilt, so values that depend on the host application (the
 * admin URL prefix, the API prefix, the app name) cannot be baked in at build time. The Blade shell
 * prints them as JSON in `window.KusikusiAdmin` (see resources/views/app.blade.php and
 * AdminServiceProvider::runtimeConfig()), and the SPA reads them here.
 */
export interface AdminConfig {
    /** URL path the admin is served under, e.g. "/admin". The router uses it as its base. */
    basePath: string
    /** URL path of the JSON API, e.g. "/api/v1". */
    apiPrefix: string
    /** Sanctum route that sets the XSRF-TOKEN cookie, e.g. "/sanctum/csrf-cookie". */
    csrfCookieUrl: string
    /** The application name (config app.name), shown in the sidebar and the page title. */
    appName: string
}

declare global {
    interface Window {
        KusikusiAdmin?: Partial<AdminConfig>
    }
}

/** Defaults matching the package and Sanctum defaults, used for anything the shell did not set. */
const defaults: AdminConfig = {
    basePath: '/admin',
    apiPrefix: '/api/v1',
    csrfCookieUrl: '/sanctum/csrf-cookie',
    appName: 'KusikusiCMS',
}

/**
 * Read the runtime configuration printed by the Blade shell, falling back to the defaults.
 */
export function getConfig(): AdminConfig {
    const injected = typeof window !== 'undefined' ? (window.KusikusiAdmin ?? {}) : {}

    return { ...defaults, ...injected }
}

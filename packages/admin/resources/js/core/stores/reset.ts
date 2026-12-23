/**
 * A Pinia plugin that lets every store be reset to its initial state, and a helper that resets them
 * all at once.
 *
 * Why: when a user signs out, any data loaded for them (entities, permissions, ...) must not stay in
 * memory for the next person who signs in on the same tab. Setup stores (the style used here) have no
 * built-in `$reset()`, so this plugin snapshots each store's state when it is created and restores it
 * on demand. The auth store calls {@link resetAllStores} on logout.
 */
import type { PiniaPluginContext } from 'pinia'

const resetters = new Set<() => void>()

/**
 * Pinia plugin: install with `pinia.use(resetPlugin)`. Every store created afterwards gets a working
 * `$reset()` and is registered for {@link resetAllStores}.
 */
export function resetPlugin({ store }: PiniaPluginContext): void {
    // A JSON copy drops Vue's reactive proxies; store state must be JSON-serializable anyway.
    const initial = JSON.stringify(store.$state)
    const reset = () => store.$patch((state) => Object.assign(state, JSON.parse(initial)))

    store.$reset = reset
    resetters.add(reset)
}

/** Reset every store that has been created so far to its initial state. */
export function resetAllStores(): void {
    resetters.forEach((reset) => reset())
}

/**
 * Setup file for every project that runs inside workerd: gives `globalThis` its own `fetch`.
 * The runtime inherits it from the global scope's prototype, and MSW only replaces an own,
 * configurable property, so without this a mocked request would reach the real network.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

if (!Object.hasOwn(globalThis, "fetch")) {
	Object.defineProperty(globalThis, "fetch", {
		value: globalThis.fetch,
		configurable: true,
		enumerable: true,
		writable: true,
	});
}

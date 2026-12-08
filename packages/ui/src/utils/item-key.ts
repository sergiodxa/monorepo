/**
 * Reads the `key` a caller set on the element its render function returned, so a collection
 * that wraps each drawn item in a scope of its own can carry that key onto the wrapper and
 * keep items matched by identity when the list reorders.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

/** A key Remix accepts on an element. */
export type ItemKey = string | number | bigint;

/**
 * The key on `node` when it is an element carrying one, or `fallback` otherwise, so an item
 * drawn without a key still gets a stable position-based one.
 *
 * @param node What the collection's render function returned for one item.
 * @param fallback The key to use when `node` carries none, usually the item's index.
 * @returns The key to set on the wrapper around `node`.
 * @example itemKey(render(item, index), index)
 */
export function itemKey(node: RemixNode, fallback: ItemKey): ItemKey {
	if (typeof node !== "object" || node === null || Array.isArray(node)) return fallback;
	let key: unknown = Reflect.get(node, "key");
	if (typeof key === "string" || typeof key === "number" || typeof key === "bigint") return key;
	return fallback;
}

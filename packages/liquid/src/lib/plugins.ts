/**
 * Merges plugins into the filters, tags and visitors a template runs with, in the order
 * given. A name two plugins both define fails unless the later one lists it in `overrides`,
 * so combining plugins never silently swaps one plugin's filter or tag for another's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Liquid } from "../index.js";

import { LiquidPluginError } from "./errors.js";

/**
 * Merges plugins in order.
 *
 * @param plugins - The plugins, later ones on top of earlier ones
 * @returns The merged set, or the first name two plugins define without an override
 */
export function mergePlugins(
	plugins: Liquid.Plugin[],
): Result<Liquid.PluginSet, LiquidPluginError> {
	let filters: Record<string, Liquid.Filter> = {};
	let tags: Record<string, Liquid.TagHandler> = {};
	let visitors: Liquid.Visitor[] = [];
	for (let plugin of plugins) {
		let overrides = new Set(plugin.overrides);
		let clash = merge(filters, plugin.filters, overrides);
		if (clash !== null) return failure(new LiquidPluginError("duplicate-filter", { name: clash }));
		clash = merge(tags, plugin.tags, overrides);
		if (clash !== null) return failure(new LiquidPluginError("duplicate-tag", { name: clash }));
		if (plugin.visitors) visitors.push(...plugin.visitors);
	}
	return success({ filters, tags, visitors });
}

/**
 * Copies one plugin's entries onto the merged ones.
 *
 * @returns The first name already defined and not overridden, or null when every entry fit
 */
function merge<T>(
	target: Record<string, T>,
	source: Record<string, T> | undefined,
	overrides: ReadonlySet<string>,
): string | null {
	if (!source) return null;
	for (let name of Object.keys(source)) {
		if (Object.hasOwn(target, name) && !overrides.has(name)) return name;
	}
	for (let name of Object.keys(source)) {
		Object.defineProperty(target, name, {
			value: source[name],
			enumerable: true,
			writable: true,
			configurable: true,
		});
	}
	return null;
}

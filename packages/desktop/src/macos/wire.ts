/**
 * Turns view trees and widget styles into the plain JSON the bridge carries: a `Color` (anything
 * with `toRgb()`) becomes its sRGB channels, which the host reads like any other color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WidgetStyle } from "../config.js";

/** `value` with every convertible color replaced by its sRGB channels, arrays and objects copied. */
export function toWire(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(toWire);
	if (typeof value !== "object" || value === null) return value;
	let convertible = value as Partial<WidgetStyle.Convertible>;
	if (typeof convertible.toRgb === "function") return convertible.toRgb();
	let plain: Record<string, unknown> = {};
	for (let [key, item] of Object.entries(value)) plain[key] = toWire(item);
	return plain;
}

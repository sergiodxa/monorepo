/**
 * Both languages say the same things: a text missing from one of them, or that asks for other values, fails
 * here instead of showing in the other language in the middle of the game. Spanish may also ask for the
 * gender of a noun, which English has no use for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import en from "./en";
import es from "./es";

/** Every text by its path, with the values it asks for in order. */
function asksOf(texts: object, path = ""): Array<[path: string, asks: string]> {
	return Object.entries(texts).flatMap(([key, value]: [string, unknown]) => {
		let at = `${path}.${key}`;
		if (typeof value === "object" && value !== null) return asksOf(value, at);
		let asks = new Set(
			String(value)
				.match(/\{?\$\w+/g)
				?.map((ask) => ask.replace("{", "")),
		);
		asks.delete("$gender");
		return [[at, [...asks].sort().join()]];
	});
}

test("both languages have the same texts and ask for the same values", () => {
	expect(Object.fromEntries(asksOf(es))).toEqual(Object.fromEntries(asksOf(en)));
});

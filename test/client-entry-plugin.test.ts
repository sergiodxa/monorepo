/**
 * The island identity plugin: an island module gets its `file:` identity, and the same file
 * imported as text keeps its source byte for byte, however the call is wrapped.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { clientEntryIdentity } from "./client-entry-plugin.ts";

/** An island written on one line, the form the formatter keeps for a short call. */
const SOURCE = "export const Menu = clientEntry(import.meta.url, function Menu() {});";

/** The plugin's transform, run as Vite would for a module under `/app`. */
function transform(code: string, id: string) {
	let plugin = clientEntryIdentity();
	(plugin.configResolved as (config: { root: string }) => void)({ root: "/app" });
	return (plugin.transform as (code: string, id: string) => { code: string } | undefined)(code, id);
}

describe("clientEntryIdentity", () => {
	test("gives an island its file identity", () => {
		expect(transform(SOURCE, "/app/components/menu.tsx")?.code).toBe(
			'export const Menu = clientEntry("file:components/menu.tsx#Menu", function Menu() {});',
		);
	});

	test("leaves a module imported as text alone", () => {
		let raw = `export default ${JSON.stringify(SOURCE)}`;
		expect(transform(raw, "/app/components/menu.tsx?raw")).toBeUndefined();
	});
});

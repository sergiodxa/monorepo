/**
 * Vite plugin that lets an app hydrate the islands workspace packages ship without listing
 * them. A package names its island by specifier so any bundler can map it; swapping that name
 * for `import.meta.url` hands it to the Remix plugin, which gives each island its own chunk.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Plugin } from "vite";

/** A `clientEntry("<package specifier>#<Export>", …)` call, up to the end of its first argument. */
const PACKAGE_ENTRY_CALL = /(\bclientEntry\(\s*)"@[^"#]+#(\w+)"/g;

/**
 * Covers packages linked from the workspace, whose source Vite serves file by file. An island
 * installed under `node_modules` keeps its specifier, because the dev server refuses to serve
 * a pre-bundled dependency's file as a browser entry.
 *
 * @returns A plugin that runs ahead of `remix()` wherever it sits in the `plugins` list.
 */
export function packageIslands(): Plugin {
	return {
		name: "package-islands",
		enforce: "pre",

		/**
		 * Rewrites an island only when the module exports it under the name its specifier gives,
		 * since the Remix plugin takes the export's name as the island's.
		 * @param code Module source.
		 * @param id Resolved module id; one with a query (`?raw`) keeps its source untouched.
		 */
		transform(code: string, id: string) {
			if (id.includes("?") || id.includes("/node_modules/")) return undefined;
			if (!code.includes("clientEntry")) return undefined;

			let rewritten = code.replace(PACKAGE_ENTRY_CALL, (call, head: string, name: string) =>
				new RegExp(`\\bexport\\s+(?:const|let)\\s+${name}\\b`).test(code)
					? `${head}import.meta.url`
					: call,
			);

			return rewritten === code ? undefined : { code: rewritten, map: null };
		},
	};
}

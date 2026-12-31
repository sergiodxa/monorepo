/**
 * Runs inside a story's page: hydrates its islands with the app's own copy of Remix, presses what
 * the story marks, keeps the page in the chosen color scheme, and keeps the reader on the story by
 * stopping every navigation left to the browser, since its routes belong to the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { run as runRemix } from "@remix-run/component";

import { FRAME_PATH, READY_MARK, RUNTIME_META, STORIES_PATH } from "./names.js";
import { stopNavigation } from "./navigation.js";
import { pressMarked } from "./press.js";
import { onServerChange } from "./reload.js";
import { followScheme } from "./scheme.js";

void start().then(() => performance.mark(READY_MARK));

/** Registers before Remix does, so a navigation is stopped before Remix would follow it. */
async function start() {
	window.navigation?.addEventListener("navigate", stopNavigation);
	followScheme();
	if (window.parent === window) onServerChange(() => window.location.reload());

	let href = document.querySelector<HTMLMetaElement>(`meta[name="${RUNTIME_META}"]`)?.content;
	if (href === undefined) return pressMarked();
	let { run }: { run: typeof runRemix } = await import(href);
	let app = run({
		async loadModule(moduleUrl, exportName) {
			let module = await import(moduleUrl);
			return module[exportName];
		},
		async resolveFrame(src, options) {
			let story = decodeURIComponent(window.location.pathname.slice(STORIES_PATH.length));
			let query = new URLSearchParams({ src, story });
			return await fetch(`${FRAME_PATH}?${query}`, { signal: options?.signal });
		},
	});
	await app.ready();
	pressMarked();
}

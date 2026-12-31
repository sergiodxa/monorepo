/**
 * Runs in the browsing UI: hydrates its islands, follows its links in place so the sidebar
 * keeps its scroll and filter, and brings both the list and the open story up to date when the
 * source changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { run } from "@remix-run/component";

import { STORY_FRAME_ID } from "./names.js";
import { onServerChange } from "./reload.js";

const APP = run({
	async loadModule(moduleUrl, exportName) {
		let module = await import(moduleUrl);
		return module[exportName];
	},
});

onServerChange(() => {
	void APP.frames.top.reload();
	let frame = document.getElementById(STORY_FRAME_ID);
	if (frame instanceof HTMLIFrameElement) frame.contentWindow?.location.reload();
});

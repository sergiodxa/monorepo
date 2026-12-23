/**
 * Why JS: a page-wide Escape shortcut needs a key listener. No-JS baseline: the host is a
 * plain link that clears the filters when clicked. It listens last, so a selection, an open
 * dialog or popover, or a text field each takes Escape first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MixinFactory } from "@remix-run/component";

import { createMixin } from "@remix-run/component";

import { isListKey } from "../utils/key-target.js";

/**
 * Clicks the host `<a>` on an unclaimed Escape, so navigation, prefetch and frame targeting
 * stay the link's own. The listener sits on the window in the bubble phase, so every handler
 * on the document (a detail sheet closing) claims the key first, in whichever order they mount.
 *
 * @example <a href={clearHref} mix={[escapeLink()]}>Clear filters</a>
 */
export const escapeLink: MixinFactory<HTMLAnchorElement, []> = createMixin<HTMLAnchorElement, []>(
	(handle) => {
		let controller: AbortController | undefined;

		handle.addEventListener("insert", (event) => {
			controller?.abort();
			controller = new AbortController();
			let link = event.node;
			link.ownerDocument.defaultView?.addEventListener(
				"keydown",
				(key) => {
					if (key.key !== "Escape" || key.shiftKey || !isListKey(key)) return;
					key.preventDefault();
					link.click();
				},
				{ signal: controller.signal },
			);
		});

		handle.addEventListener("remove", () => {
			controller?.abort();
			controller = undefined;
		});
	},
);

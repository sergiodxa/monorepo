/**
 * Keeps the first copy of each Remix style tag on a full page. The search frame repeats
 * rules the document head already carries, and the first copy is the one whose container
 * query opens the landing gutter before the client runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

/** The header the frame runtime sends when it asks for a frame rather than a page. */
const FRAME_REQUEST_HEADER = "X-Remix-Frame";

/** One Remix style tag, including the rule id that identifies a repeated copy. */
const REMIX_STYLE_TAG = '<style\\b[^>]*\\sdata-rmx-style="([^"]+)"[^>]*>[\\s\\S]*?<\\/style>';

/**
 * Removes every Remix style tag whose rule id already appeared earlier in `html`.
 * The first copy stays, so the cascade a reader sees before hydration matches the
 * order the client keeps when it adopts those tags.
 *
 * @param html A rendered document.
 * @returns The same document with later copies of a style tag removed.
 */
export function dropRepeatedRemixStyles(html: string): string {
	let seen = new Set<string>();
	let pattern = new RegExp(REMIX_STYLE_TAG, "g");
	return html.replace(pattern, (tag, id: string) => {
		if (seen.has(id)) return "";
		seen.add(id);
		return tag;
	});
}

/**
 * Rewrites a full HTML page so each Remix rule appears once. A frame response keeps
 * every tag it rendered, since the client adopts those tags when the frame arrives.
 */
export default function remixStyles(): Middleware {
	return async (context, next) => {
		let response = await next();
		if (context.request.headers.has(FRAME_REQUEST_HEADER)) return response;
		let type = response.headers.get("content-type") ?? "";
		if (!type.includes("text/html")) return response;

		let html = await response.text();
		let cleaned = dropRepeatedRemixStyles(html);
		let headers = new Headers(response.headers);
		headers.delete("content-length");
		return new Response(cleaned, {
			status: response.status,
			statusText: response.statusText,
			headers,
		});
	};
}

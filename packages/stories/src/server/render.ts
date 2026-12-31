/**
 * Renders a view to a complete HTML string with a given copy of Remix, resolving its islands to
 * compiled scripts and its frames to the HTML the caller has for them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { renderToStream } from "@remix-run/component/server";
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Assets } from "./assets.js";

import { toError } from "./project.js";

/** What a render works with. */
export interface RenderOptions {
	/** From the copy of Remix the view's own modules import. */
	renderToStream: typeof renderToStream;
	assets: Assets;
	/** HTML for a `<Frame>`, given its `src`. */
	frame?: (src: string) => Promise<string>;
}

/**
 * Renders `node` to its end, so an error inside a frame or an island counts too.
 *
 * @returns The HTML, or the first error the render raised.
 */
export async function renderHTML(
	node: RemixNode,
	options: RenderOptions,
): Promise<Result<string, Error>> {
	let { renderToStream, assets, frame } = options;
	let errors: unknown[] = [];
	let html = "";
	try {
		let stream = renderToStream(node, {
			onError: (error) => errors.push(error),
			resolveFrame: frame,
			resolveClientEntry: (entryId, component) => assets.clientEntry(entryId, component.name),
		});
		html = await new Response(stream).text();
	} catch (thrown) {
		errors.push(thrown);
	}
	return errors.length > 0 ? failure(toError(errors[0])) : success(html);
}

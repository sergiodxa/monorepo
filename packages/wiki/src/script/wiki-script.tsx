/**
 * The one script a wiki's pages run. It applies the choices a reader keeps in the browser before the page is
 * painted, since the page itself is cached once for everyone, and each part works with the others missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";

import { unsafeHTML } from "@remix-run/component";

import { SORTABLE_SOURCE } from "../article/sortable-source.js";
import { SPOILER_SOURCE } from "../article/spoiler-setting.js";
import { READING_SOURCE } from "../theme/reading-settings.js";

/**
 * The parts of the script. Each is text rather than a function turned into text, so what a bundler does to
 * these modules never reaches the page and the hash stays the same for a CSP that lists it.
 */
const SOURCE = [SPOILER_SOURCE, READING_SOURCE, SORTABLE_SOURCE].join("\n");

/**
 * What a Content Security Policy lists to allow the script without a nonce. A page a browser
 * revalidates keeps the nonce it was first sent with, so a wiki whose pages are cached lists this.
 *
 * @example { scriptSrc: ["self", WIKI_SCRIPT_HASH] }
 */
export const WIKI_SCRIPT_HASH = "sha256-ykvNTk7ris1zoVwhOdhgbOXwAELbZ3k+wmu7aEVbnnQ=";

/** Types of {@link WikiScript}. */
export namespace WikiScript {
	/** What lets the script run under the document's Content Security Policy. */
	export interface Props {
		nonce?: string;
	}
}

/**
 * Applies the reader's choices. It goes in the document's `<head>`, before the page is painted; without
 * it every spoiler still opens on its own, a sortable table keeps its order and the page follows the device's colors.
 *
 * @example <head><WikiScript nonce={nonce} /></head>
 */
export function WikiScript(handle: Handle<WikiScript.Props>) {
	return () => <script nonce={handle.props.nonce} innerHTML={unsafeHTML(SOURCE)} />;
}

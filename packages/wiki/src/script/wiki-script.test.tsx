/**
 * Tests that the published hash is the one of the script, since a wrong one leaves every wiki that lists it
 * in its policy without the script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "@remix-run/component/server";
import { expect, test } from "vitest";

import { WIKI_SCRIPT_HASH, WikiScript } from "./wiki-script.js";

test("publishes the hash of the script a page carries", async () => {
	let html = await renderToString(<WikiScript />);
	let source = html.slice(html.indexOf(">") + 1, html.lastIndexOf("</script>"));
	let digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
	expect(WIKI_SCRIPT_HASH).toBe(`sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}`);
});

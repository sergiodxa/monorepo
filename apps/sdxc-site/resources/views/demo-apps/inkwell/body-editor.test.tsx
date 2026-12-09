/**
 * The post body editor rendered on the server, where a component's lifetime signal is a
 * stand-in the Workers runtime refuses as a listener's `signal`, so the island subscribes to
 * its editor only once it mounts in the browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Editor } from "@sdxc/wysiwyg";
import { renderToString } from "remix/component/server";
import { afterEach, expect, test, vi } from "vitest";

import { markdownDocumentJSON } from "~/resources/views/demo-apps/rich-text-markdown";

import { BodyEditor } from "./body-editor.tsx";

afterEach(() => {
	vi.restoreAllMocks();
});

test("renders on the server without subscribing to the editor", async () => {
	let listen = vi.spyOn(Editor.prototype, "addEventListener");
	let html = await renderToString(
		<BodyEditor
			name="body"
			aria-label="Body"
			placeholder="Start writing…"
			document={markdownDocumentJSON("Hello")}
		/>,
	);
	expect(html).toContain('aria-label="Formatting"');
	expect(listen).not.toHaveBeenCalled();
});

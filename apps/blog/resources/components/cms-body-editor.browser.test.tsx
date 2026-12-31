/**
 * Tests the CMS body editor in a real browser: it opens on the document the server sends,
 * posts that document back as JSON the server stores as Markdown, and the toolbar's
 * formatting reaches the posted field.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { parse } from "remix/data-schema";
import { afterEach, describe, expect, onTestFinished, test } from "vitest";

import { DOCUMENT_BODY } from "~/app/http/validators/cms/body";
import { editorDocument } from "~/app/services/editor-document";
import { CmsBodyEditor } from "~/resources/components/cms-body-editor";

/** The body every test opens: a paragraph, a section heading and a list. */
const BODY = "Hello world.\n\n## A section\n\n- One point\n- Another point\n";

/** The editor the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Mounts the editor on `markdown` as the server would send it, inside a form. */
function mount(markdown: string): { form: HTMLFormElement; editable: HTMLElement } {
	let json = editorDocument(markdown);
	if (json === null) throw new Error("The body did not parse");
	mounted = render(
		<form>
			<CmsBodyEditor
				name="content_document"
				label="Content"
				placeholder="Start writing"
				document={json}
			/>
		</form>,
	);
	let form = mounted.$("form");
	let editable = mounted.$('[contenteditable="true"]');
	if (!(form instanceof HTMLFormElement) || !(editable instanceof HTMLElement)) {
		throw new Error("The editor did not mount");
	}
	return { form, editable };
}

/** @returns The Markdown the server stores for the document the form posts */
function posted(form: HTMLFormElement): string {
	return parse(DOCUMENT_BODY, new FormData(form).get("content_document"));
}

describe("CmsBodyEditor", () => {
	test("draws the server's document and posts it back unchanged", () => {
		let { form, editable } = mount(BODY);

		expect(editable.querySelector("h2")?.textContent).toBe("A section");
		expect(editable.querySelectorAll("li")).toHaveLength(2);
		expect(posted(form)).toBe(BODY);
	});

	test("covers the text that scrolls under the toolbar", () => {
		let { form } = mount(BODY);
		let toolbar = form.querySelector('[role="toolbar"]')!;

		expect(getComputedStyle(toolbar).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
	});

	test("posts a word bolded from the toolbar as Markdown", async () => {
		let { form, editable } = mount(BODY);
		let text = editable.querySelector("p")?.firstChild;
		if (!text) throw new Error("The paragraph has no text");
		editable.focus();
		let range = document.createRange();
		range.setStart(text, 0);
		range.setEnd(text, 5);
		getSelection()?.removeAllRanges();
		getSelection()?.addRange(range);
		document.dispatchEvent(new Event("selectionchange"));
		await new Promise((resolve) => setTimeout(resolve, 0));

		let bold = mounted?.$('button[aria-label="Bold"]');
		if (!(bold instanceof HTMLButtonElement)) throw new Error("The toolbar has no Bold button");
		bold.click();

		expect(posted(form)).toBe(BODY.replace("Hello", "**Hello**"));
	});

	test("keeps a wide code block inside a narrow column", async () => {
		let { form, editable } = mount(
			'Before.\n\n```tsx {% path="app/http/controllers/feed.tsx" %}\n' +
				"export default createAction(routes.feed, async (ctx) => ctx.render(<Feed />));\n```\n",
		);
		form.style.inlineSize = "340px";
		await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

		expect(editable.getBoundingClientRect().width).toBeLessThanOrEqual(340);
		let title = editable.querySelector("[data-slot=code-title]");
		expect(title?.getBoundingClientRect().width).toBeGreaterThan(120);
	});

	test("draws a link apart from the text around it under a reset that clears anchors", () => {
		let reset = document.createElement("style");
		reset.textContent =
			"@layer reset, rmx; @layer reset { a { color: inherit; text-decoration: none } }";
		document.head.insertBefore(reset, document.head.firstChild);
		onTestFinished(() => {
			reset.remove();
		});
		let { editable } = mount("Read [the guide](https://example.com/guide) first.\n");
		let link = editable.querySelector("a");
		if (!link) throw new Error("The link did not render");

		expect(getComputedStyle(link).textDecorationLine).toBe("underline");
	});
});

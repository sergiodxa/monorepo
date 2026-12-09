/**
 * Files reaching the editor in a real browser: a pasted screenshot and a file dropped at a
 * point, each shown at once and swapped for its uploaded URL, while a block dragged by its
 * handle still moves as before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { Markdown } from "@sdxc/markdown";
import { afterEach, describe, expect, test } from "vitest";

import { WysiwygBlockHandle, WysiwygEditor } from "./ui.js";

import type { ImageSource } from "./index.js";

import { defaultExtensions, Editor, uploads } from "./index.js";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/**
 * Mounts an editor with `uploads` and a block handle inside a form, the caret at the end
 * of the first block, and returns the uploads it starts so a test settles each by hand.
 */
function mount(source: string) {
	let parsed = Markdown.parse(source);
	if (parsed.status !== "success") throw parsed.error;
	let pending: Array<{ file: File; resolve(image: ImageSource): void }> = [];
	let editor = new Editor(parsed.data.document, {
		extensions: [
			...defaultExtensions(),
			uploads({ upload: (file) => new Promise((resolve) => pending.push({ file, resolve })) }),
		],
	});
	let form = document.createElement("form");
	document.body.append(form);
	mounted = render(
		<>
			<WysiwygEditor editor={editor} name="body" aria-label="Body" />
			<WysiwygBlockHandle editor={editor} aria-label="Drag to move">
				::
			</WysiwygBlockHandle>
		</>,
		{ container: form },
	);
	let root = form.querySelector<HTMLElement>("[data-wysiwyg]") as HTMLElement;
	root.focus();
	let range = document.createRange();
	range.selectNodeContents(root.querySelector("[data-textblock]") as HTMLElement);
	range.collapse(false);
	getSelection()?.removeAllRanges();
	getSelection()?.addRange(range);
	let markdown = (): string => {
		let value = (form.elements.namedItem("body") as HTMLInputElement).value;
		let written = Markdown.stringify(JSON.parse(value) as Markdown.Document);
		if (written.status !== "success") throw written.error;
		return written.data.replace(/blob:[^)\s]+/g, "blob:");
	};
	return { root, editor, pending, markdown };
}

/** @returns A transfer carrying one PNG file, as a screenshot or a file from the desktop arrives */
function withImage(): DataTransfer {
	let data = new DataTransfer();
	data.items.add(new File([new Uint8Array([137, 80, 78, 71])], "shot.png", { type: "image/png" }));
	return data;
}

/** Lets settled promise callbacks run. */
async function flush(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("uploads", () => {
	test("a pasted screenshot shows at the caret, then takes its uploaded URL", async () => {
		let { root, pending, markdown } = mount("Look");
		let event = new ClipboardEvent("paste", {
			clipboardData: withImage(),
			bubbles: true,
			cancelable: true,
		});
		root.dispatchEvent(event);
		expect(event.defaultPrevented).toBe(true);
		expect(markdown()).toBe("Look![](blob:)\n");
		expect(root.querySelector("img")?.src).toMatch(/^blob:/);
		pending[0]?.resolve({ src: "https://cdn.com/shot.png", alt: "Chart" });
		await flush();
		expect(markdown()).toBe("Look![Chart](https://cdn.com/shot.png)\n");
		expect(root.querySelector("img")?.getAttribute("src")).toBe("https://cdn.com/shot.png");
	});

	test("a file dropped from the desktop lands where it is dropped", async () => {
		let { root, pending, markdown } = mount("one\n\ntwo");
		let second = root.children[1] as HTMLElement;
		let box = second.getBoundingClientRect();
		let at = {
			bubbles: true,
			cancelable: true,
			dataTransfer: withImage(),
			clientX: box.left + 1,
			clientY: box.top + box.height / 2,
		};
		let over = new DragEvent("dragover", at);
		root.dispatchEvent(over);
		expect(over.defaultPrevented).toBe(true);
		let drop = new DragEvent("drop", at);
		root.dispatchEvent(drop);
		expect(drop.defaultPrevented).toBe(true);
		expect(markdown()).toBe("one\n\n![](blob:)two\n");
		pending[0]?.resolve({ src: "/two.png" });
		await flush();
		expect(markdown()).toBe("one\n\n![](/two.png)two\n");
	});

	test("a block dragged by its handle still moves, with files taken", () => {
		let { root, markdown } = mount("one\n\ntwo\n\nthree");
		(root.children[0] as HTMLElement).dispatchEvent(
			new PointerEvent("pointermove", { bubbles: true }),
		);
		let handle = document.querySelector("[data-wysiwyg-handle]") as HTMLElement;
		let data = new DataTransfer();
		handle.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: data }));
		let last = (root.children[2] as HTMLElement).getBoundingClientRect();
		let below = { bubbles: true, cancelable: true, dataTransfer: data, clientY: last.bottom - 1 };
		root.dispatchEvent(new DragEvent("dragover", below));
		root.dispatchEvent(new DragEvent("drop", below));
		expect(markdown()).toBe("two\n\nthree\n\none\n");
	});
});

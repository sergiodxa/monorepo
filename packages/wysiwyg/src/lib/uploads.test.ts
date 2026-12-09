/**
 * Images inserted at the caret, rewritten anywhere in the tree, and the `uploads` extension
 * swapping a placeholder for the uploaded URL outside undo, or removing it when the upload fails.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { EditorChangeEvent, ImageSource } from "../index.js";

import { defaultExtensions, Editor, insertImages, mapImages, uploads } from "../index.js";
import { marked, markdownOf, stateOf } from "../test/helpers.js";

/** An upload the test settles by hand, so it decides when the URL arrives. */
interface Pending {
	file: File;
	resolve(image: ImageSource): void;
	reject(error: unknown): void;
}

/** @returns An editor over `source` with `uploads`, and the uploads it has started */
function uploadingEditor(source: string, failed: File[] = []) {
	let pending: Pending[] = [];
	let editor = new Editor(stateOf(source).document, {
		extensions: [
			...defaultExtensions(),
			uploads({
				upload: (file) => new Promise((resolve, reject) => pending.push({ file, resolve, reject })),
				failed: (file) => failed.push(file),
			}),
		],
	});
	editor.run((state) => ({ ...state, selection: stateOf(source).selection }));
	return { editor, pending };
}

/** @returns A small PNG file named `name` */
function png(name = "shot.png"): File {
	return new File([new Uint8Array([137, 80, 78, 71])], name, { type: "image/png" });
}

/** @returns The document with every `blob:` URL written as `blob:`, which differ per run */
function withoutBlobIds(markdown: string): string {
	return markdown.replace(/blob:[^)\s]+/g, "blob:");
}

/** Lets settled promise callbacks run. */
async function flush(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("insertImages", () => {
	test("inserts images at the caret, inside the paragraph around it", () => {
		let state = insertImages(stateOf("Look |here"), [{ src: "/a.png", alt: "A" }]);
		expect(marked(state)).toBe("Look ![A](/a.png)|here\n");
	});

	test("replaces the selection", () => {
		let state = insertImages(stateOf("«old»"), [{ src: "/a.png" }, { src: "/b.png" }]);
		expect(marked(state)).toBe("![](/a.png)![](/b.png)|\n");
	});
});

describe("mapImages", () => {
	test("rewrites images at any depth, inside links and list items", () => {
		let state = stateOf("- [![a](/a.png)](/x) and ![b](/b.png)|");
		let next = mapImages(state, (image) => ({ ...image, src: image.src.replace("/", "/cdn/") }));
		expect(markdownOf(next)).toBe("- [![a](/cdn/a.png)](/x) and ![b](/cdn/b.png)\n");
	});

	test("removes an image the change returns null for", () => {
		let next = mapImages(stateOf("one ![a](/a.png) two|"), () => null);
		expect(markdownOf(next)).toBe("one  two\n");
	});

	test("returns the same state when nothing changes", () => {
		let state = stateOf("![a](/a.png)|");
		expect(mapImages(state, (image) => image)).toBe(state);
	});
});

describe("uploads", () => {
	test("shows a placeholder at once and swaps in the uploaded URL and alt text", async () => {
		let { editor, pending } = uploadingEditor("Hi | there");
		expect(editor.insertFiles([png()])).toBe(true);
		expect(withoutBlobIds(markdownOf(editor.state))).toBe("Hi ![](blob:) there\n");
		pending[0]?.resolve({ src: "https://cdn.com/shot.png", alt: "A chart" });
		await flush();
		expect(markdownOf(editor.state)).toBe("Hi ![A chart](https://cdn.com/shot.png) there\n");
	});

	test("reports the swap as this editor's own change, for collaborators and the form", async () => {
		let { editor, pending } = uploadingEditor("|");
		let origins: (string | undefined)[] = [];
		editor.addEventListener("change", (event: EditorChangeEvent) => origins.push(event.origin));
		editor.insertFiles([png()]);
		pending[0]?.resolve({ src: "/up.png" });
		await flush();
		expect(origins).toEqual([undefined, undefined]);
	});

	test("one undo takes the image out, and redo brings back the uploaded URL", async () => {
		let { editor, pending } = uploadingEditor("Hi | there");
		editor.insertFiles([png()]);
		pending[0]?.resolve({ src: "/up.png" });
		await flush();
		editor.undo();
		expect(markdownOf(editor.state)).toBe("Hi  there\n");
		editor.redo();
		expect(markdownOf(editor.state)).toBe("Hi ![](/up.png) there\n");
	});

	test("an upload finishing after an undo swaps the placeholder a redo brings back", async () => {
		let { editor, pending } = uploadingEditor("Hi | there");
		editor.insertFiles([png()]);
		editor.undo();
		pending[0]?.resolve({ src: "/up.png" });
		await flush();
		expect(markdownOf(editor.state)).toBe("Hi  there\n");
		editor.redo();
		expect(markdownOf(editor.state)).toBe("Hi ![](/up.png) there\n");
	});

	test("a failed upload removes its placeholder and tells the app", async () => {
		let failed: File[] = [];
		let { editor, pending } = uploadingEditor("Hi | there", failed);
		let file = png();
		editor.insertFiles([file]);
		pending[0]?.reject(new Error("Too large"));
		await flush();
		expect(markdownOf(editor.state)).toBe("Hi  there\n");
		expect(failed).toEqual([file]);
	});

	test("leaves files it does not accept, and files in a code block, to the next step", () => {
		let { editor } = uploadingEditor("|");
		let text = new File(["hi"], "notes.txt", { type: "text/plain" });
		expect(editor.insertFiles([text])).toBe(false);
		let code = uploadingEditor("```\n|\n```").editor;
		expect(code.insertFiles([png()])).toBe(false);
	});
});

/**
 * Images from files: inserting image nodes at the selection, rewriting them anywhere in the
 * tree, and the `uploads` extension that shows a pasted or dropped file at once and swaps in
 * the URL the app's upload returns, so the document only ever holds image nodes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Extension } from "./extension.js";
import type { EditorState } from "./state.js";

import { insertBlocks } from "./paste.js";
import { ordered, settle, textblockAt } from "./state.js";
import { NO_POSITION } from "./tree.js";

/** An image to insert or the one an upload produced: where it loads from and its alt text. */
export interface ImageSource {
	src: string;
	/** @default "" */
	alt?: string;
}

/**
 * Inserts images at the selection, side by side in the text around the caret, replacing
 * whatever the selection covers.
 *
 * @example insertImages(state, [{ src: "/cat.png", alt: "A cat" }])
 */
export function insertImages(state: EditorState, images: ImageSource[]): EditorState {
	let paragraph: Markdown.Paragraph = {
		type: "paragraph",
		attributes: {},
		children: images.map((image) => imageNode(image)),
		position: NO_POSITION,
	};
	return insertBlocks(state, [paragraph]);
}

/** @returns An image node, its alt text as the one text child Markdown gives it */
function imageNode(image: ImageSource): Markdown.Image {
	return {
		type: "image",
		src: image.src,
		children: [{ type: "text", value: image.alt ?? "", position: NO_POSITION }],
		position: NO_POSITION,
	};
}

/**
 * Rewrites every image in the document, at any depth: `change` returns the image to keep,
 * a new one in its place, or `null` to remove it. A pass that changes nothing returns
 * `state` itself, so running it through the editor records nothing.
 *
 * @example mapImages(state, (image) => (image.src === blob ? { ...image, src: url } : image))
 */
export function mapImages(
	state: EditorState,
	change: (image: Markdown.Image) => Markdown.Image | null,
): EditorState {
	let document = mapNode(state.document, change);
	if (document === state.document) return state;
	return settle(document, state.selection, state.marks);
}

/** The recursion behind {@link mapImages}; a subtree without a changed image comes back as is. */
function mapNode<N extends Markdown.Node>(
	node: N,
	change: (image: Markdown.Image) => Markdown.Image | null,
): N {
	if (!("children" in node) || !Array.isArray(node.children)) return node;
	let changed = false;
	let children: Markdown.Node[] = [];
	for (let child of node.children as Markdown.Node[]) {
		let next = child.type === "image" ? change(child) : mapNode(child, change);
		if (next !== child) changed = true;
		if (next) children.push(next);
	}
	return changed ? { ...node, children } : node;
}

/** What {@link uploads} needs from the app. */
export interface UploadOptions {
	/**
	 * Stores one file and resolves to where it loads from, optionally with alt text asked for
	 * meanwhile; a rejection removes the file's placeholder.
	 */
	upload(file: File): Promise<ImageSource>;
	/**
	 * Which files to take; the rest fall through to the next extension or the browser.
	 *
	 * @default Files whose type starts with `image/`
	 */
	accept?(file: File): boolean;
	/** Hears an upload that failed, after its placeholder is gone, for the app to say so. */
	failed?(file: File, error: unknown): void;
}

/**
 * Uploads pasted, dropped and `editor.insertFiles` images: each shows at once from a `blob:`
 * URL, which `editor.amend` swaps for the uploaded one when `upload` resolves, out of undo
 * and seen by collaborators and the posted value. An undo that brings the placeholder back swaps it again.
 *
 * @example new Editor(document, { extensions: [...defaultExtensions(), uploads({ upload: send })] })
 */
export function uploads(options: UploadOptions): Extension {
	let accept = (file: File): boolean =>
		options.accept ? options.accept(file) : file.type.startsWith("image/");
	let settled = new Map<string, ImageSource | null>();
	let swap = (image: Markdown.Image): Markdown.Image | null => {
		let result = settled.get(image.src);
		if (result === undefined) return image;
		return result && imageNode({ alt: textOfImage(image), ...result });
	};
	return {
		files(files, { state, editor }) {
			let taken = files.filter(accept);
			let [from] = ordered(state.selection);
			if (taken.length === 0 || textblockAt(state.document, from.path)?.type === "code") {
				return undefined;
			}
			let placeholders = taken.map((file) => ({ file, src: URL.createObjectURL(file) }));
			for (let { file, src } of placeholders) {
				let finish = (result: ImageSource | null, error?: unknown) => {
					settled.set(src, result);
					editor.amend((current) => mapImages(current, swap));
					URL.revokeObjectURL(src);
					if (!result) options.failed?.(file, error);
				};
				options.upload(file).then(
					(result) => finish(result),
					(error: unknown) => finish(null, error),
				);
			}
			return insertImages(
				state,
				placeholders.map(({ src }) => ({ src })),
			);
		},
		update(editor) {
			if (settled.size === 0) return;
			let state = editor.state;
			if (mapImages(state, swap) !== state) editor.amend((current) => mapImages(current, swap));
		},
	};
}

/** @returns An image's alt text, which Markdown keeps as its children */
function textOfImage(image: Markdown.Image): string {
	return image.children.map((child) => ("value" in child ? child.value : "")).join("");
}

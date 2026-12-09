/**
 * What `WysiwygEditor` shares with the pieces drawn beside it: the CSS anchor names it keeps
 * over the caret, the selection and the hovered block, which block the pointer is over, and
 * the blocks a handle is dragging. Each is keyed by editor, so two editors never share one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BlockRange } from "./lib/blocks.js";
import type { Editor } from "./lib/editor.js";

import { TypedEventTarget } from "./lib/events.js";

/** The CSS anchor names one editor's drawing keeps. */
export interface AnchorNames {
	/** A zero-width box at the caret. */
	caret: string;
	/** The box around the selection. */
	selection: string;
	/** The top-level block under the pointer, which a block handle sits beside. */
	block: string;
}

/** Each editor's anchor names. */
const ANCHORS = new WeakMap<Editor, AnchorNames>();

/** How many editors have been given anchor names, which keeps each name unique. */
const ANCHOR_COUNT = { value: 0 };

/**
 * @returns The CSS anchor names `WysiwygEditor` keeps for `editor`, for a popover placed with
 * `position-anchor`, such as a toolbar floating over selected text
 * @example popover.style.setProperty("position-anchor", anchorsOf(editor).selection)
 */
export function anchorsOf(editor: Editor): AnchorNames {
	let names = ANCHORS.get(editor);
	if (!names) {
		ANCHOR_COUNT.value += 1;
		let count = ANCHOR_COUNT.value;
		names = {
			caret: `--wysiwyg-caret-${count}`,
			selection: `--wysiwyg-selection-${count}`,
			block: `--wysiwyg-block-${count}`,
		};
		ANCHORS.set(editor, names);
	}
	return names;
}

/** How long the pointer may be off both the editor and its handle before the handle hides. */
const HIDE_MS = 300;

/** The events a {@link BlockHover} dispatches. */
interface BlockHoverEvents {
	change: Event;
}

/**
 * The top-level block under the pointer, or `undefined` once the pointer has been away from
 * the editor and its handle for a moment, so moving from a block to its handle keeps it.
 */
export class BlockHover extends TypedEventTarget<BlockHoverEvents> {
	index: number | undefined;
	#timer: ReturnType<typeof setTimeout> | undefined;

	/** Points at the block at `index`. */
	show(index: number): void {
		this.stay();
		if (index === this.index) return;
		this.index = index;
		this.dispatchEvent(new Event("change"));
	}

	/** Forgets the block shortly, unless the pointer comes back first. */
	hideSoon(): void {
		this.stay();
		this.#timer = setTimeout(() => {
			this.index = undefined;
			this.dispatchEvent(new Event("change"));
		}, HIDE_MS);
	}

	/** Keeps the block, as when the pointer reaches the handle. */
	stay(): void {
		clearTimeout(this.#timer);
	}
}

/** Each editor's hovered block. */
const HOVERS = new WeakMap<Editor, BlockHover>();

/** @returns The hovered block of `editor`'s drawing */
export function blockHoverOf(editor: Editor): BlockHover {
	let hover = HOVERS.get(editor);
	if (!hover) {
		hover = new BlockHover();
		HOVERS.set(editor, hover);
	}
	return hover;
}

/** The blocks a handle is dragging, and from which editor, while a drag is under way. */
export const DRAGGING: { value: { editor: Editor; range: BlockRange } | undefined } = {
	value: undefined,
};

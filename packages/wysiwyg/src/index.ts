/**
 * A rich-text editor's model over `@sdxc/markdown`'s document tree: the state, and the pure
 * functions that type, delete, format, paste and undo over it. Nothing here touches the
 * DOM, so every edit runs and is tested as a function from JSON to JSON.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export type { History } from "./lib/history.js";
export type { Input } from "./lib/input.js";
export type { PastedNode } from "./lib/paste.js";
export type { Mark, MarkType } from "./lib/runs.js";
export type { EditorState, Point, Selection } from "./lib/state.js";
export type { BlockType, ListKind } from "./lib/format.js";
export type { Path } from "./lib/tree.js";

export {
	deleteBackward,
	deleteForward,
	deleteSelection,
	insertLineBreak,
	insertParagraph,
	insertText,
} from "./lib/edit.js";
export {
	blockTypeAt,
	hasMark,
	listKindAt,
	setBlockType,
	setLink,
	toggleBlockquote,
	toggleChecked,
	toggleList,
	toggleMark,
} from "./lib/format.js";
export { createHistory, record, redo, undo } from "./lib/history.js";
export { applyInput } from "./lib/input.js";
export { normalize } from "./lib/normalize.js";
export { fromHTML, fromText, insertBlocks } from "./lib/paste.js";
export { caret, createState, isCollapsed } from "./lib/state.js";

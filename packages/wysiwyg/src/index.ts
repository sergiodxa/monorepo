/**
 * A rich-text editor over `@sdxc/markdown`'s document tree: the `Editor` instance an app
 * keeps and attaches to any `contenteditable` element, and the pure functions it runs, each
 * from one JSON state to the next. It loads no Markdown parser or stringifier.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export type { BlockRange, BlockSelection } from "./lib/blocks.js";
export type { CodeLines } from "./lib/code.js";
export type { Decoration } from "./lib/decorations.js";
export type {
	IslandRenderer,
	NodeView,
	NodeViewContext,
	NodeViewFactory,
	ViewLookup,
} from "./lib/dom.js";
export type { Extension, FilesContext, KeyCommand, PasteContext } from "./lib/extension.js";
export type { History, Step } from "./lib/history.js";
export type { Input } from "./lib/input.js";
export type { PastedNode } from "./lib/paste.js";
export type { Operation, Patch } from "./lib/patch.js";
export type { InputRule, InputRuleMatch } from "./lib/rules.js";
export type { Mention, SlashCommand, SuggestRange } from "./lib/suggest.js";
export type { EditorReference, ReferenceSuggestion } from "./lib/references.js";
export type { Mark, MarkType, Run } from "./lib/runs.js";
export type { EditorState, Point, Selection } from "./lib/state.js";
export type { Authority, Commit, Peer, Push, PushOutcome } from "./lib/sync.js";
export type { BlockType, ListKind } from "./lib/format.js";
export type { Path, Textblock } from "./lib/tree.js";

export {
	deleteBackward,
	deleteForward,
	deleteSelection,
	insertInline,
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
	wrapBlocks,
} from "./lib/format.js";
export {
	BLOCKS_MIME_TYPE,
	blocksOfSelection,
	blocksText,
	moveBlocks,
	removeBlocks,
	selectedContent,
	selectionOverBlocks,
} from "./lib/blocks.js";
export {
	followLineMarks,
	followLines,
	lineAt,
	lineMarkAt,
	markedLines,
	markLines,
	markOf,
	selectedCodeLines,
	setLineMark,
	sharedMark,
} from "./lib/code.js";
export { Editor, EditorChangeEvent, EditorSelectEvent } from "./lib/editor.js";
export {
	blockKeys,
	defaultExtensions,
	defaultKeys,
	keyName,
	linkOnPaste,
	markdownOptions,
	normalizeKey,
} from "./lib/extension.js";
export { TypedEventTarget } from "./lib/events.js";
export { createHistory, rebase, record, redo, undo } from "./lib/history.js";
export { blockIdAt, findBlock, withBlockId } from "./lib/ids.js";
export { applyInput } from "./lib/input.js";
export { normalize } from "./lib/normalize.js";
export { applyPatch, diff, invert, mapSelection, pointerOfPath, transform } from "./lib/patch.js";
export { fromHTML, fromText, insertBlocks } from "./lib/paste.js";
export {
	applyInputRules,
	blockRule,
	deleteBetween,
	insertBlock,
	insertThematicBreak,
	markdownRules,
	markRule,
	shortcodeRule,
} from "./lib/rules.js";
export { runsOf, withRuns } from "./lib/runs.js";
export type { ImageSource, UploadOptions } from "./lib/uploads.js";
export { insertImages, mapImages, uploads } from "./lib/uploads.js";
export { CrossReferences, crossReferences, referenceSuggestions } from "./lib/references.js";
export {
	defaultSlashCommands,
	mentions,
	slashCommands,
	Suggestions,
	SuggestionsChangeEvent,
	triggerAt,
} from "./lib/suggest.js";
export {
	caret,
	comparePoints,
	createState,
	isCollapsed,
	ordered,
	runsAt,
	settle,
	textblockAt,
} from "./lib/state.js";
export { acceptPush, Collaboration, commitsSince, createAuthority } from "./lib/sync.js";
export { isBlockTag, nodeAt, replaceAt } from "./lib/tree.js";

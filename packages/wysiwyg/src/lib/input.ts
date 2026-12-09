/**
 * Maps a `beforeinput` input type onto the editing function it asks for. It lives apart
 * from the view so the mapping is tested as data, and so an app that drives the editor
 * from its own toolbar or shortcuts reaches the same functions the keyboard does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EditorState } from "./state.js";

import {
	deleteBackward,
	deleteForward,
	deleteSelection,
	insertLineBreak,
	insertParagraph,
	insertText,
} from "./edit.js";
import { toggleMark } from "./format.js";

/** What an input event carries that the mapping reads. */
export interface Input {
	inputType: string;
	data?: string | null;
}

/**
 * Applies one input to a state. The view sets a deletion's target range as the selection
 * first, so a word or line delete removes that range; without one it removes a character.
 *
 * @returns The next state, or `undefined` for an input type the editor does not edit with
 * @example applyInput(state, { inputType: "insertText", data: "a" })
 */
export function applyInput(state: EditorState, input: Input): EditorState | undefined {
	switch (input.inputType) {
		case "insertText":
		case "insertReplacementText":
			return input.data ? insertText(state, input.data) : undefined;
		case "insertParagraph":
			return insertParagraph(state);
		case "insertLineBreak":
			return insertLineBreak(state);
		case "deleteContentBackward":
		case "deleteWordBackward":
		case "deleteSoftLineBackward":
		case "deleteHardLineBackward":
			return deleteBackward(state);
		case "deleteContentForward":
		case "deleteWordForward":
		case "deleteSoftLineForward":
		case "deleteHardLineForward":
			return deleteForward(state);
		case "deleteContent":
		case "deleteByCut":
		case "deleteByDrag":
			return deleteSelection(state);
		case "formatBold":
			return toggleMark(state, "strong");
		case "formatItalic":
			return toggleMark(state, "emphasis");
		case "formatStrikeThrough":
			return toggleMark(state, "strikethrough");
		default:
			return undefined;
	}
}

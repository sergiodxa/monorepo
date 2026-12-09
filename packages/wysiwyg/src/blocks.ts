/**
 * Blocks beyond Markdown's own for `@sdxc/wysiwyg`: callouts, toggles, columns and embeds,
 * plus code blocks edited with their file name, language and line marks.
 * Each is a function returning one extension plus its slash commands, so an app's bundle holds
 * only the blocks it uses; every one saves as Markdown that renders without the editor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export type {
	CodeBlocksLabels,
	CodeBlocksOptions,
	CodeLineMark,
	CodeToken,
	CodeTokenizer,
} from "./blocks/code.js";
export type { EmbedsOptions } from "./blocks/embeds.js";
export type { EmbedProvider } from "@sdxc/markdown/plugin/embeds";

export { calloutCommands, callouts } from "./blocks/callouts.js";
export { codeBlocks } from "./blocks/code.js";
export { columnCommands, columns } from "./blocks/columns.js";
export { embedCommands, embedFrame, embeds } from "./blocks/embeds.js";
export { gist, vimeo, x, youtube } from "@sdxc/markdown/plugin/embeds";
export { toggleCommands, toggles } from "./blocks/toggles.js";

/**
 * A `Markdown.walk` visitor that turns every soft line break into a hard one, so a
 * newline the author typed renders as a new line the way GitHub comments, chat
 * messages and other user-written content expect.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

/**
 * Builds the visitor. Each `softBreak` becomes a `hardBreak` at the same position, which
 * `Markdown.stringify` writes as a backslash before the newline, so a stringified walk
 * parses back to the same hard breaks.
 *
 * @returns A visitor to pass to `Markdown.walk`, alone or spread beside others
 * @example Markdown.walk(document, breaks())
 */
export function breaks() {
	return {
		softBreak(node): Markdown.HardBreak {
			return { type: "hardBreak", position: node.position };
		},
	} satisfies Markdown.Visitor;
}

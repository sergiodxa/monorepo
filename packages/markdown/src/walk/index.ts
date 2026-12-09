/**
 * The tree walker on its own entry point, so code that lints or transforms a document
 * tree, such as one posted from an editor, imports no parser or writer.
 * `Markdown.walk` and `Markdown.compose` call these same functions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

import { composeVisitors } from "../lib/compose.js";
import { walkNode } from "../lib/walk.js";

/**
 * Rewrites a tree through a visitor, returning a new node and sharing every
 * subtree no handler touched. A handler that throws lands on the failure
 * branch carrying the position it was standing on.
 *
 * @param node - The node to walk, which the result is returned as
 * @param visitor - Handlers keyed by node type
 * @returns The rewritten node, wrapped in a promise when a handler is asynchronous
 * @example walk(document, { code: () => null })
 */
export function walk<N extends Markdown.Node, V extends Markdown.Visitor>(
	node: N,
	visitor: V,
): Markdown.Walked<V, N> {
	return walkNode(node, visitor) as Markdown.Walked<V, N>;
}

/**
 * Merges visitors into one for a single walk. Handlers for the same node type run in
 * the order given, each on the node the previous one returned; a handler that removes
 * the node, splices it, or changes its type ends the chain for that node.
 *
 * @param visitors - The visitors to merge, in the order their handlers run
 * @returns One visitor, asynchronous only when one of the handlers is
 * @example walk(document, compose(headings(), typography()))
 */
export function compose<V extends Markdown.Visitor[]>(...visitors: V): Markdown.Composed<V> {
	return composeVisitors(visitors) as Markdown.Composed<V>;
}

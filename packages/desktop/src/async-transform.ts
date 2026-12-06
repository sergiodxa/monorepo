/**
 * The build rewrite that carries `AsyncLocalStorage` stores across `await`: JavaScriptCore
 * resumes an awaiting function without running any user code, so each pause in the bundled
 * JavaScript is wrapped to restore the frame captured before it, on fulfilment and rejection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";
import { parseSync } from "oxc-parser";

/** The local name every rewritten module reads the runtime's helpers through. */
export const HELPERS = "__sdxc_ac";

/**
 * The binding each rewritten module starts with, kept on the first line so every other
 * line keeps its number. Without the runtime, identity helpers leave each `await` as it was.
 */
export const HELPERS_PRELUDE =
	`var ${HELPERS}=globalThis[Symbol.for("sdxc.async-context")]||` +
	"{c:function(){},b:function(v){return v},r:function(f,v){return v},e:function(){}};";

/** The ESTree shape the walk reads: every node has a type and its source offsets. */
interface AstNode {
	type: string;
	start: number;
	end: number;
	[key: string]: unknown;
}

/** Text to splice in at one offset. */
interface Insertion {
	at: number;
	text: string;
	/** Closes something opened earlier, so it goes before openings at the same offset. */
	closing: boolean;
	/**
	 * Record order: openings at one offset go first-recorded first, closings last-recorded
	 * first, so a node records its outer pair before its inner one.
	 */
	order: number;
}

/** What the walk knows about the enclosing function. */
interface Scope {
	async: boolean;
	generator: boolean;
}

/** The state one rewrite accumulates. */
interface Rewrite {
	insertions: Insertion[];
	/** How many `for await` loops have a saved-frame variable so far. */
	loops: number;
}

/** The scope of module code, where top-level `await` is allowed. */
const MODULE_SCOPE: Scope = { async: true, generator: false };

/** Node types that start a new function scope. */
const FUNCTIONS = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);

/**
 * Rewrites every `await`, every `yield` of an async generator and every `for await` loop
 * in the ES module `code`. Answers `null` when it has none, so the file is left untouched,
 * and a failure when the code does not parse.
 */
export function transformAsyncContext(
	code: string,
	filename: string,
): Result<string | null, Error> {
	if (!code.includes("await") && !code.includes("yield")) return success(null);
	let parsed = parseSync(filename, code, { sourceType: "module", lang: "js" });
	let problem = parsed.errors[0];
	if (problem !== undefined) {
		return failure(new Error(`Cannot parse ${filename}: ${problem.message}`));
	}
	let rewrite: Rewrite = { insertions: [], loops: 0 };
	walk(parsed.program as unknown as AstNode, MODULE_SCOPE, null, rewrite);
	if (rewrite.insertions.length === 0) return success(null);
	return success(prelude(splice(code, rewrite.insertions)));
}

/** `code` with {@link HELPERS_PRELUDE} at the start, after a hashbang line when it has one. */
function prelude(code: string): string {
	if (!code.startsWith("#!")) return HELPERS_PRELUDE + code;
	let lineEnd = code.indexOf("\n") + 1;
	return code.slice(0, lineEnd) + HELPERS_PRELUDE + code.slice(lineEnd);
}

/** Applies every insertion in one pass, in offset order. */
function splice(code: string, insertions: Insertion[]): string {
	let sorted = [...insertions].sort((a, b) => {
		if (a.at !== b.at) return a.at - b.at;
		if (a.closing !== b.closing) return a.closing ? -1 : 1;
		return a.closing ? b.order - a.order : a.order - b.order;
	});
	let parts: string[] = [];
	let from = 0;
	for (let { at, text } of sorted) {
		parts.push(code.slice(from, at), text);
		from = at;
	}
	parts.push(code.slice(from));
	return parts.join("");
}

/** Records `text` at `at`. */
function insert(rewrite: Rewrite, at: number, text: string, closing: boolean): void {
	rewrite.insertions.push({ at, text, closing, order: rewrite.insertions.length });
}

/** Narrows a property of a node to a child node. */
function isNode(value: unknown): value is AstNode {
	return (
		typeof value === "object" && value !== null && typeof Reflect.get(value, "type") === "string"
	);
}

/**
 * Visits `node` and its children in source order. `labelStart` is the offset of the
 * labels directly in front of `node`, so a wrapped loop keeps them attached to it.
 */
function walk(node: AstNode, scope: Scope, labelStart: number | null, rewrite: Rewrite): void {
	let inner = scope;
	if (FUNCTIONS.has(node.type)) {
		inner = { async: node["async"] === true, generator: node["generator"] === true };
	} else if (node.type === "AwaitExpression") {
		rewriteAwait(node, rewrite);
	} else if (node.type === "YieldExpression" && scope.async && scope.generator) {
		insert(rewrite, node.start, `${HELPERS}.r(${HELPERS}.c(),`, false);
		insert(rewrite, node.end, ")", true);
	} else if (node.type === "ForOfStatement" && node["await"] === true) {
		rewriteForAwait(node, labelStart ?? node.start, rewrite);
	}
	for (let key in node) {
		if (key === "type" || key === "start" || key === "end") continue;
		let child = node[key];
		if (Array.isArray(child)) {
			for (let item of child) if (isNode(item)) walk(item, inner, null, rewrite);
		} else if (isNode(child)) {
			let labels = node.type === "LabeledStatement" && key === "body";
			walk(child, inner, labels ? (labelStart ?? node.start) : null, rewrite);
		}
	}
}

/** `await x` becomes `r(c(), await b(x))`: the frame saved first is restored on resumption. */
function rewriteAwait(node: AstNode, rewrite: Rewrite): void {
	let argument = node["argument"];
	if (!isNode(argument)) return;
	insert(rewrite, node.start, `${HELPERS}.r(${HELPERS}.c(),`, false);
	insert(rewrite, node.end, ")", true);
	insert(rewrite, argument.start, `${HELPERS}.b(`, false);
	insert(rewrite, argument.end, ")", true);
}

/**
 * Saves the frame before a `for await` loop, restores it at the top of every iteration,
 * and again however the loop ends: each step of the loop is an implicit `await`.
 */
function rewriteForAwait(node: AstNode, start: number, rewrite: Rewrite): void {
	let body = node["body"];
	if (!isNode(body)) return;
	rewrite.loops += 1;
	let saved = `__sdxc_f${rewrite.loops}`;
	let restore = `${HELPERS}.e(${saved});`;
	insert(rewrite, start, `{let ${saved}=${HELPERS}.c();try{`, false);
	insert(rewrite, node.end, `}finally{${restore}}}`, true);
	if (body.type === "BlockStatement") {
		insert(rewrite, body.start + 1, restore, false);
	} else {
		insert(rewrite, body.start, `{${restore}`, false);
		insert(rewrite, body.end, "}", true);
	}
}

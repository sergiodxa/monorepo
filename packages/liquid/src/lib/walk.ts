/**
 * Walks a template depth first, letting visitor handlers replace, splice or remove
 * nodes. A walk copies only the nodes on the path to a change, so an untouched
 * template comes back as the same object and keeps its compiled closures.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Liquid } from "../index.js";

import { LiquidWalkError } from "./errors.js";

/** Fields of a node that hold child node lists. */
const CHILD_LISTS = ["lead", "children", "else"] as const;

/**
 * Walks a node.
 *
 * @param node - The template or node to walk
 * @param visitor - Handlers keyed by node type
 * @returns The walked node, or the error a handler threw
 */
export function walkNode<N extends Liquid.Node | Liquid.Template>(
	node: N,
	visitor: Liquid.Visitor,
): Result<N, LiquidWalkError> {
	let state: { error: LiquidWalkError | null } = { error: null };
	if (node.type === "template") {
		let children = walkList(node.children, visitor, state);
		if (state.error) return failure(state.error);
		return success(children === node.children ? node : ({ ...node, children } as N));
	}
	let result = walkList([node as Liquid.Node], visitor, state);
	if (state.error) return failure(state.error);
	if (result.length !== 1) return failure(new LiquidWalkError("node-removed", {}));
	return success(result[0] as N);
}

/** Walks a list, returning the same array when nothing in it changed. */
function walkList(
	nodes: Liquid.Node[],
	visitor: Liquid.Visitor,
	state: { error: LiquidWalkError | null },
): Liquid.Node[] {
	let changed = false;
	let result: Liquid.Node[] = [];
	for (let node of nodes) {
		if (state.error) return nodes;
		let walked = walkChildren(node, visitor, state);
		let handler = visitor[walked.type] as ((node: Liquid.Node) => Liquid.Visited) | undefined;
		let visited: Liquid.Visited = walked;
		if (handler) {
			try {
				let returned = handler(walked);
				if (returned !== undefined) visited = returned;
			} catch (error) {
				state.error = new LiquidWalkError(
					"visitor-failed",
					{ type: walked.type, reason: error instanceof Error ? error.message : String(error) },
					{ cause: error, position: walked.position },
				);
				return nodes;
			}
		}
		if (visited === null) {
			changed = true;
			continue;
		}
		if (Array.isArray(visited)) {
			changed = true;
			result.push(...visited);
			continue;
		}
		if (visited !== node) changed = true;
		result.push(visited as Liquid.Node);
	}
	return changed ? result : nodes;
}

/** Walks a node's child lists, copying the node only when one changed. */
function walkChildren(
	node: Liquid.Node,
	visitor: Liquid.Visitor,
	state: { error: LiquidWalkError | null },
): Liquid.Node {
	let copy: Record<string, unknown> | null = null;
	let record = node as unknown as Record<string, unknown>;
	for (let key of CHILD_LISTS) {
		let list = record[key];
		if (!Array.isArray(list)) continue;
		let walked = walkList(list as Liquid.Node[], visitor, state);
		if (walked !== list) {
			copy ??= { ...record };
			copy[key] = walked;
		}
	}
	if (node.type === "if") {
		let branches = node.branches.map((branch) => {
			let children = walkList(branch.children, visitor, state);
			return children === branch.children ? branch : { ...branch, children };
		});
		if (branches.some((branch, index) => branch !== node.branches[index])) {
			copy ??= { ...record };
			copy.branches = branches;
		}
	}
	if (node.type === "case") {
		let whens = node.whens.map((when) => {
			let children = walkList(when.children, visitor, state);
			return children === when.children ? when : { ...when, children };
		});
		if (whens.some((when, index) => when !== node.whens[index])) {
			copy ??= { ...record };
			copy.whens = whens;
		}
	}
	return (copy as unknown as Liquid.Node) ?? node;
}

/**
 * Merges visitors: handlers for one type run in order, each on what the last returned,
 * and a handler that removes or splices the node ends the chain for it.
 *
 * @param visitors - The visitors to merge
 */
export function composeVisitors(visitors: Liquid.Visitor[]): Liquid.Visitor {
	let merged: Record<string, (node: Liquid.Node) => Liquid.Visited> = {};
	let types = new Set(visitors.flatMap((visitor) => Object.keys(visitor)));
	for (let type of types) {
		let handlers = visitors
			.map(
				(visitor) =>
					visitor[type as Liquid.Node["type"]] as
						| ((node: Liquid.Node) => Liquid.Visited)
						| undefined,
			)
			.filter((handler) => handler !== undefined);
		merged[type] = (node) => {
			let current: Liquid.Node = node;
			for (let handler of handlers) {
				let returned = handler(current);
				if (returned === undefined) continue;
				if (returned === null || Array.isArray(returned)) return returned;
				current = returned as Liquid.Node;
			}
			return current;
		};
	}
	return merged as Liquid.Visitor;
}

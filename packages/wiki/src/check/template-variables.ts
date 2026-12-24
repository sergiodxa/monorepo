/**
 * Finds variables a template misspells. Running it shows only the ones its branches reach, so this follows
 * every branch, knowing what each loop goes over and what each name was assigned.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Liquid } from "@sdxc/liquid";

import { templateVariables } from "../theme/template-data.js";

import { SAMPLE_SCREENS } from "./sample-screens.js";

/** What can be read from a value; `null` for one whose fields are unknown until the template runs. */
type Shape = { fields: Record<string, Shape> } | { item: Shape } | "value" | null;

/** A misspelled variable. */
export interface VariableProblem {
	message: string;
	position: Liquid.Position;
}

/** What Liquid itself answers for lists and texts. */
const LIST_MEMBERS = new Set(["first", "last"]);

/** The shape of a sample; an empty list says nothing about what it would hold. */
function shapeOf(value: unknown): Shape {
	if (Array.isArray(value)) return { item: value.map(shapeOf).reduce(merge, null) };
	if (typeof value !== "object" || value === null) return value === null ? null : "value";
	return {
		fields: Object.fromEntries(Object.entries(value).map(([key, field]) => [key, shapeOf(field)])),
	};
}

/** What two samples of one variable tell together. */
function merge(a: Shape, b: Shape): Shape {
	if (a === null || a === "value") return b ?? a;
	if (b === null || b === "value") return a;
	if ("item" in a) return "item" in b ? { item: merge(a.item, b.item) } : a;
	if ("item" in b) return a;
	let fields = { ...a.fields };
	for (let [key, shape] of Object.entries(b.fields))
		fields[key] = merge(fields[key] ?? null, shape);
	return { fields };
}

/** Everything a template receives, over every kind of screen. */
function receivedVariables(): Record<string, Shape> {
	let shape = SAMPLE_SCREENS.map((screen) =>
		shapeOf(templateVariables(screen, { logo: "/logo.png" })),
	).reduce(merge);
	return shape !== null && typeof shape === "object" && "fields" in shape ? shape.fields : {};
}

/**
 * @param template - A parsed template
 * @returns Each variable that does not exist, with what does
 */
export function checkVariables(template: Liquid.Template): VariableProblem[] {
	let problems: VariableProblem[] = [];
	let assigned = assignments(template.children);
	let scope: Record<string, Shape> = { ...receivedVariables() };
	for (let name of assigned.keys()) scope[name] = null;

	function read(expression: Liquid.Expression, position: Liquid.Position): Shape {
		if (expression.type === "range") {
			read(expression.start, position);
			read(expression.end, position);
			return { item: "value" };
		}
		if (expression.type !== "variable") return "value";
		return follow(expression, position);
	}

	/** Reads a variable part by part, reporting the first that is not there. */
	function follow({ path }: Liquid.Variable, position: Liquid.Position): Shape {
		let [root, ...parts] = path;
		for (let part of path) if (typeof part === "object") read(part, position);
		if (typeof root !== "string") return null;
		if (!Object.hasOwn(scope, root)) {
			let names = Object.keys(scope).join(", ");
			problems.push({
				message: `Undefined variable '${root}'; templates receive ${names}`,
				position,
			});
			return null;
		}

		let shape: Shape = scope[root]!;
		let owner = root;
		for (let part of parts) {
			if (part === "size") return "value";
			if (shape === null || typeof part === "object") {
				shape = shape !== null && typeof shape === "object" && "item" in shape ? shape.item : null;
				continue;
			}
			if (shape !== "value" && "item" in shape && isListMember(part)) {
				shape = shape.item;
				continue;
			}
			if (shape !== "value" && "fields" in shape && Object.hasOwn(shape.fields, part)) {
				shape = shape.fields[part]!;
				owner += `.${part}`;
				continue;
			}
			let known = shape !== "value" && "fields" in shape ? Object.keys(shape.fields) : [];
			let reason =
				known.length > 0 ? `'${owner}' has ${known.join(", ")}` : `'${owner}' has no such field`;
			problems.push({ message: `Undefined variable '${owner}.${part}'; ${reason}`, position });
			return null;
		}
		return shape;
	}

	function readFiltered(
		{ expression, filters }: Liquid.Filtered,
		position: Liquid.Position,
	): Shape {
		let shape = read(expression, position);
		for (let { args, keywords = {} } of filters) {
			for (let argument of [...args, ...Object.values(keywords)]) read(argument, position);
		}
		return filters.length === 0 ? shape : null;
	}

	function readCondition(condition: Liquid.Condition, position: Liquid.Position): void {
		if (condition.type === "not") return readCondition(condition.condition, position);
		if ("left" in condition) {
			readCondition(condition.left, position);
			readCondition(condition.right, position);
			return;
		}
		read(condition, position);
	}

	/** Visits a loop's body with the names only it has. */
	function loop(node: Liquid.For | Liquid.Tablerow): void {
		let shape = read(node.collection, node.position);
		for (let option of [node.limit, node.offset]) {
			if (typeof option === "object") read(option, node.position);
		}
		let outer = scope;
		scope = {
			...scope,
			forloop: null,
			tablerowloop: null,
			[node.variable]:
				shape !== null && typeof shape === "object" && "item" in shape ? shape.item : null,
		};
		visit(node.children);
		scope = outer;
	}

	function visit(nodes: Liquid.Node[]): void {
		for (let node of nodes) visitNode(node);
	}

	function visitNode(node: Liquid.Node): void {
		let { position } = node;
		switch (node.type) {
			case "output":
				readFiltered(node.value, position);
				break;
			case "assign": {
				let shape = readFiltered(node.value, position);
				if (assigned.get(node.name) === 1) scope[node.name] = shape;
				break;
			}
			case "capture":
				visit(node.children);
				break;
			case "if":
				for (let branch of node.branches) {
					readCondition(branch.condition, position);
					visit(branch.children);
				}
				visit(node.else ?? []);
				break;
			case "case":
				read(node.subject, position);
				for (let when of node.whens) {
					for (let value of when.values) read(value, position);
					visit(when.children);
				}
				visit(node.else ?? []);
				break;
			case "for":
				loop(node);
				visit(node.else ?? []);
				break;
			case "tablerow":
				loop(node);
				break;
			case "cycle":
				for (let value of node.values) read(value, position);
				break;
			case "liquid":
				visit(node.children);
				break;
			default:
		}
	}

	visit(template.children);
	return problems;
}

/** Whether a part of a path picks an item of a list. */
function isListMember(part: string | number): boolean {
	return typeof part === "number" || LIST_MEMBERS.has(part);
}

/** How many times each name is assigned, wherever it is written. */
function assignments(nodes: Liquid.Node[]): Map<string, number> {
	let counts = new Map<string, number>();
	Liquid.walk(
		{ type: "template", children: nodes },
		{ assign: count, capture: count, increment: count, decrement: count },
	);

	function count({ name }: { name: string }): undefined {
		counts.set(name, (counts.get(name) ?? 0) + 1);
	}
	return counts;
}

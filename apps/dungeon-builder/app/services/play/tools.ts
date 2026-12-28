/**
 * What a player holds in the hand: the tools of the bar and of its rows, the order each one gives, and the
 * line of tiles that dragging one covers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Order, PieceId, Point, Refusal, SpeciesId } from "~/app/services/game/types";

import { PIECE_COST, SPECIES } from "~/app/services/game/balance";

export type ToolId = "dig" | "fill" | PieceId | SpeciesId | "remove";

/** What opens a row of options over the bar. */
export type Category = "traps" | "rooms" | "monsters";

/** The tools that are always on the bar, by their keys. */
export const FIXED = { dig: "Q", fill: "E", remove: "V" } as const;

/** The key that opens each row. Letters stay clear of the ones that move the view. */
export const ROW_KEYS: Readonly<Record<Category, string>> = {
	traps: "R",
	rooms: "T",
	monsters: "F",
};

/** The rows, in the order of the bar. */
export const CATEGORIES = Object.keys(ROW_KEYS) as readonly Category[];

/** The name a row has on the page, by which its button and its key find it. */
export function rowIdOf(category: Category): string {
	return `row-${category}`;
}

/** The key of each place for a favorite monster. */
export const FAVORITE_KEYS = ["Z", "X", "C", "N"] as const;

/** How many options of a row have a number. */
export const NUMBERED = 9;

/** The pieces that give a room its purpose; every other one is a trap. */
const CENTERS: ReadonlySet<string> = new Set<PieceId>(["chest", "nest"]);

function isSpecies(tool: ToolId): tool is SpeciesId {
	return Object.hasOwn(SPECIES, tool);
}

function isPiece(tool: ToolId): tool is PieceId {
	return Object.hasOwn(PIECE_COST, tool);
}

/** The row a tool is chosen from, or null for the ones that are always on the bar. */
export function categoryOf(tool: ToolId): Category | null {
	if (isSpecies(tool)) return "monsters";
	if (!isPiece(tool)) return null;
	return CENTERS.has(tool) ? "rooms" : "traps";
}

/** What a row offers: everything of its kind in the catalogs of the game, from the cheapest. */
export function optionsOf(category: Category): ToolId[] {
	let prices: Record<string, number> = { ...PIECE_COST };
	for (let [id, { cost }] of Object.entries(SPECIES)) prices[id] = cost;
	return (Object.keys(prices) as ToolId[])
		.filter((tool) => categoryOf(tool) === category)
		.toSorted((one, other) => prices[one]! - prices[other]!);
}

/** Whether dragging a tool covers a line of tiles. */
export function isLine(tool: ToolId): boolean {
	return tool === "dig" || tool === "fill";
}

/** The order a tool gives on a tile. */
export function orderOf(tool: ToolId, { x, y }: Point): Order {
	if (isSpecies(tool)) return { do: "summon", species: tool, x, y };
	if (isPiece(tool)) return { do: "place", piece: tool, x, y };
	return { do: tool, x, y };
}

/** The tiles from one to another, each beside the one before: along the longer side, then the other. */
export function lineOf(from: Point, to: Point): Point[] {
	let at = { x: from.x, y: from.y };
	let tiles = [{ ...at }];
	let isWide = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);
	for (let side of isWide ? (["x", "y"] as const) : (["y", "x"] as const)) {
		while (at[side] !== to[side]) {
			at[side] += Math.sign(to[side] - at[side]);
			tiles.push({ ...at });
		}
	}
	return tiles;
}

/** What the plan asks of the rules. */
export interface Rules {
	readonly world: { readonly ether: number };
	check(order: Order): Refusal | null;
	cost(order: Order): number;
}

/** One tile of a plan. */
export interface PlannedTile extends Point {
	refusal: Refusal | null;
	/** It is already as the tool would leave it, so the line passes over it. */
	isDone: boolean;
}

/** What a tool would do over some tiles, before it does it. */
export interface Plan {
	tool: ToolId;
	tiles: PlannedTile[];
	cost: number;
	/** The first reason something is refused, or null when all of it can be done. */
	refusal: Refusal | null;
}

/** The refusal of a tile that is already as each line tool leaves it; it needs no explaining. */
export const DONE: Partial<Record<ToolId, Refusal>> = { dig: "not-rock", fill: "not-floor" };

/**
 * Plans a tool over a line of tiles, in the order they are given. Digging joins each tile to the one
 * before it, and the éter runs out along the line.
 */
export function planOf(rules: Rules, tool: ToolId, line: readonly Point[]): Plan {
	let forward = planAlong(rules, tool, line);
	if (line.length < 2 || forward.refusal !== "not-joined") return forward;
	let backward = planAlong(rules, tool, line.toReversed());
	return backward.refusal === "not-joined" ? forward : backward;
}

function planAlong(rules: Rules, tool: ToolId, line: readonly Point[]): Plan {
	let cost = 0;
	let isJoined = false;
	let tiles = line.map(({ x, y }): PlannedTile => {
		let order = orderOf(tool, { x, y });
		let refusal = rules.check(order);
		if (line.length > 1 && refusal !== null && refusal === DONE[tool]) {
			isJoined = tool === "dig";
			return { x, y, refusal: null, isDone: true };
		}
		if (refusal === "not-joined" && isJoined) refusal = null;
		let price = rules.cost(order);
		if (refusal === null && cost + price > rules.world.ether && price > 0) refusal = "too-dear";
		isJoined = tool === "dig" && refusal === null;
		if (refusal === null) cost += price;
		return { x, y, refusal, isDone: false };
	});
	let refusal = tiles.find((tile) => tile.refusal !== null)?.refusal ?? null;
	return { tool, tiles, cost, refusal };
}

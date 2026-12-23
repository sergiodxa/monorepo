/**
 * The player's tools: which command a pointer gesture with each tool asks the worker for, and
 * the tiles that command covers when the worker refuses it, so a rejected plan still shows red
 * where it was aimed. Pure functions, so gestures are testable without a canvas.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DensityTier, ZoneName } from "~/app/services/simulation/catalog";
import type { Command, ShapeSummary } from "~/app/services/simulation/commands";
import type { Point } from "~/app/services/simulation/geometry";
import type { ShapeEdge, ShapeMode } from "~/app/services/simulation/ground-shaping";

import { BUILDING_TYPES, RESERVOIR_TYPE, ZONE } from "~/app/services/simulation/catalog";
import { orthogonalPath, rectFromCorners, rectTiles } from "~/app/services/simulation/geometry";

/** A tool, as the toolbar names it: zones and buildings carry what they zone or place. */
export type Tool =
	| "inspect"
	| "road"
	| "grade"
	| "demolish"
	| "reservoir"
	| "dredge"
	| "buy-land"
	| "bus-line"
	| `zone:${ZoneName}`
	| `build:${string}`;

/** The zoning tools, in toolbar order; their labels live in the bundles under `zones`. */
export const ZONE_TOOLS: ReadonlyArray<{ zone: ZoneName }> = [
	{ zone: "residential" },
	{ zone: "commercial" },
	{ zone: "industrial" },
	{ zone: "mixed" },
	{ zone: "none" },
];

/** Types reached only by a building growing into them, which the engine refuses to place new. */
const GROWN_TYPES: ReadonlySet<string> = new Set(
	Object.values(BUILDING_TYPES).flatMap((type) =>
		type.expansion === undefined ? [] : [type.expansion],
	),
);

/**
 * The building types a government places by hand, in catalog order; a type another grows into
 * is left out, since it is reached by expanding the building that names it, and so is the
 * reservoir, whose area the player marks out.
 */
export const PLACEABLE_TYPES = Object.values(BUILDING_TYPES).filter(
	(type) =>
		type.developer === "government" && !GROWN_TYPES.has(type.id) && type.id !== RESERVOIR_TYPE,
);

/** Whether the tool acts over a dragged span, rather than on the tile under the pointer. */
export function isDragTool(tool: Tool): boolean {
	return (
		tool === "road" ||
		tool === "grade" ||
		tool === "reservoir" ||
		tool === "dredge" ||
		tool.startsWith("zone:")
	);
}

/**
 * The command a gesture from `anchor` to `current` makes with `tool`, or null for the inspect
 * tool. A building is centered on `current`, so its footprint follows the pointer.
 *
 * @param shaping How the ground tool shapes its area, and the metres it levels to.
 */
export function commandFor(
	tool: Tool,
	actor: string,
	anchor: Point,
	current: Point,
	shaping: { mode: ShapeMode; elevation: number; edge?: ShapeEdge } = {
		mode: "level",
		elevation: 0,
	},
): Command | null {
	if (tool === "road") return { type: "build-road", actor, from: anchor, to: current };
	if (tool === "grade") {
		let area = rectFromCorners(anchor, current);
		let edge = shaping.edge === "wall" ? { edge: "wall" as const } : {};
		if (shaping.mode !== "level") {
			return { type: "shape-ground", actor, area, mode: shaping.mode, ...edge };
		}
		return {
			type: "shape-ground",
			actor,
			area,
			mode: "level",
			elevation: shaping.elevation,
			...edge,
		};
	}
	if (tool === "demolish") return { type: "demolish", actor, ...current };
	if (tool === "dredge") return { type: "dredge-river", actor, from: anchor.x, to: current.x };
	if (tool === "reservoir") {
		return { type: "build-reservoir", actor, area: rectFromCorners(anchor, current) };
	}
	if (tool.startsWith("zone:")) {
		let zone = tool.slice("zone:".length) as ZoneName;
		return { type: "zone", actor, zone, area: rectFromCorners(anchor, current) };
	}
	if (tool.startsWith("build:")) {
		let building = tool.slice("build:".length);
		let type = BUILDING_TYPES[building];
		if (type === undefined) return null;
		return {
			type: "place-building",
			actor,
			building,
			x: current.x - Math.floor((type.width - 1) / 2),
			y: current.y - Math.floor((type.height - 1) / 2),
		};
	}
	return null;
}

/** Every tile `command` aims at, whether or not the engine would accept it. */
export function plannedTiles(command: Command): Point[] {
	if (command.type === "build-road") return orthogonalPath(command.from, command.to);
	if (
		command.type === "zone" ||
		command.type === "grade" ||
		command.type === "shape-ground" ||
		command.type === "build-reservoir"
	) {
		return [...rectTiles(command.area)];
	}
	if (command.type === "demolish") return [{ x: command.x, y: command.y }];
	if (command.type === "place-building") {
		let type = BUILDING_TYPES[command.building];
		let width = type?.width ?? 1;
		let height = type?.height ?? 1;
		return [...rectTiles({ x: command.x, y: command.y, width, height })];
	}
	return [];
}

/**
 * The tier `zone` is painted at when the player picked `density`: that tier, or when the zone
 * refuses it, the highest tier below it the zone takes, so a pick of towers still builds as tall
 * as each zone allows. Undefined for unzoning and for a zone no tier takes.
 */
export function densityFor(
	zone: ZoneName,
	density: string,
	densities: ReadonlyArray<DensityTier>,
): string | undefined {
	if (zone === "none") return undefined;
	let picked = densities.findIndex((tier) => tier.id === density);
	let from = picked === -1 ? 0 : picked;
	for (let index = from; index >= 0; index--) {
		let tier = densities[index];
		if (tier !== undefined && tier.zones.includes(ZONE[zone])) return tier.id;
	}
	return undefined;
}

/** A zone command at the tier `densityFor` gives its zone for the player's pick. */
export function withDensity(
	command: Command | null,
	density: string,
	densities: ReadonlyArray<DensityTier>,
): Command | null {
	if (command?.type !== "zone") return command;
	let tier = densityFor(command.zone, density, densities);
	return tier === undefined ? command : { ...command, density: tier };
}

/**
 * The ground the map tints while the ground tool is in hand: the engine's latest preview, from
 * the first tile a drag covers to the area picked, and nothing under any other tool.
 */
export function shapingOf(tool: Tool, quote: { summary?: ShapeSummary } | null) {
	return tool === "grade" ? (quote?.summary ?? null) : null;
}

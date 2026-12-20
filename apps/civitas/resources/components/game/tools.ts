/**
 * The player's tools: which command a pointer gesture with each tool asks the worker for, and
 * the tiles that command covers when the worker refuses it, so a rejected plan still shows red
 * where it was aimed. Pure functions, so gestures are testable without a canvas.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ZoneName } from "~/app/services/simulation/catalog";
import type { Command, RejectionCode } from "~/app/services/simulation/commands";
import type { Point } from "~/app/services/simulation/geometry";

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import { orthogonalPath, rectFromCorners, rectTiles } from "~/app/services/simulation/geometry";

/** A tool, as the toolbar names it: zones and buildings carry what they zone or place. */
export type Tool =
	| "inspect"
	| "road"
	| "grade"
	| "demolish"
	| `zone:${ZoneName}`
	| `build:${string}`;

/** The zoning tools, in toolbar order, with their short labels. */
export const ZONE_TOOLS: ReadonlyArray<{ zone: ZoneName; label: string; name: string }> = [
	{ zone: "residential", label: "R", name: "Zone residential" },
	{ zone: "commercial", label: "C", name: "Zone commercial" },
	{ zone: "industrial", label: "I", name: "Zone industrial" },
	{ zone: "mixed", label: "R+C", name: "Zone mixed use" },
	{ zone: "none", label: "Dezone", name: "Remove zoning" },
];

/** The building types a government places by hand, in catalog order. */
export const PLACEABLE_TYPES = Object.values(BUILDING_TYPES).filter(
	(type) => type.developer === "government",
);

/** Whether the tool acts over a dragged span, rather than on the tile under the pointer. */
export function isDragTool(tool: Tool): boolean {
	return tool === "road" || tool === "grade" || tool.startsWith("zone:");
}

/**
 * The command a gesture from `anchor` to `current` makes with `tool`, or null for the inspect
 * tool. A building is centered on `current`, so its footprint follows the pointer.
 *
 * @param elevation The metres the grade tool levels its area to.
 */
export function commandFor(
	tool: Tool,
	actor: string,
	anchor: Point,
	current: Point,
	elevation = 0,
): Command | null {
	if (tool === "road") return { type: "build-road", actor, from: anchor, to: current };
	if (tool === "grade") {
		return { type: "grade", actor, area: rectFromCorners(anchor, current), elevation };
	}
	if (tool === "demolish") return { type: "demolish", actor, ...current };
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
	if (command.type === "zone" || command.type === "grade") return [...rectTiles(command.area)];
	if (command.type === "demolish") return [{ x: command.x, y: command.y }];
	if (command.type === "place-building") {
		let type = BUILDING_TYPES[command.building];
		let width = type?.width ?? 1;
		let height = type?.height ?? 1;
		return [...rectTiles({ x: command.x, y: command.y, width, height })];
	}
	return [];
}

/** What each refusal means for the player, in words that say what to do about it. */
const REJECTION_TEXT: Partial<Record<RejectionCode, string>> = {
	"uneven-ground": "The ground is too uneven here: grade it level first.",
	"elevation-out-of-range": "Pick a height from sea level up, and fill water above its surface.",
	"needs-coast": "This needs a site on the coast.",
	"needs-water": "This needs a site beside water.",
};

/** A refusal as the player reads it, falling back to the engine's own message. */
export function rejectionText(error: { code: RejectionCode; message: string }): string {
	let text = REJECTION_TEXT[error.code];
	return text === undefined ? error.message : `${text} (${error.message})`;
}

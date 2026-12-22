/**
 * What is wrong with the buildings that want the player's attention, read from what the engine
 * reports for each (its road link and the share of power and water it gets), and the map markers
 * that show it: one per building close up, one per patch of the map further out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "~/app/services/simulation/types";

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";

import type { Camera } from "./camera";

import { worldToScreen } from "./camera";

/** What can be wrong with a building, most serious first. */
export type AttentionCause = "road" | "power" | "water";

/** Every cause in the order markers list them: a building with no road out has nothing else. */
export const ATTENTION_CAUSES: ReadonlyArray<AttentionCause> = ["road", "power", "water"];

/** The share of demand below which a building counts as short of power or water. */
const UNSERVED_THRESHOLD = 0.5;

/** The capabilities a building offers the city without a street to reach it. */
const ROADLESS_CAPABILITIES: ReadonlySet<string> = new Set(["recreation"]);

/** Whether anything the building offers needs the road network: homes, jobs, utilities. */
function needsRoad(building: Building): boolean {
	let capabilities = BUILDING_TYPES[building.type]?.capabilities ?? {};
	return Object.entries(capabilities).some(
		([name, value]) => !ROADLESS_CAPABILITIES.has(name) && typeof value === "number" && value > 0,
	);
}

/**
 * What is wrong with `building`, most serious first: off the regional road network while it
 * houses, employs or serves people, or operating on less than half the power or water it needs.
 * A park serves the whole city without a street, so standing off one is no fault of a park.
 */
export function attentionCauses(building: Building): AttentionCause[] {
	let causes: AttentionCause[] = [];
	if (!building.connected && needsRoad(building)) causes.push("road");
	if (building.status !== "operating") return causes;
	let capabilities = BUILDING_TYPES[building.type]?.capabilities ?? {};
	if (
		(capabilities.electricityDemand ?? 0) > 0 &&
		building.service.electricity < UNSERVED_THRESHOLD
	)
		causes.push("power");
	if ((capabilities.waterDemand ?? 0) > 0 && building.service.water < UNSERVED_THRESHOLD)
		causes.push("water");
	return causes;
}

/** Whether `building` wants the player's attention for any cause. */
export function needsAttention(building: Building): boolean {
	return attentionCauses(building).length > 0;
}

/** A marker on the map, in screen pixels: what is wrong there and on how many buildings. */
export interface AttentionMarker {
	x: number;
	y: number;
	/** The radius of each cause's disc. */
	radius: number;
	/** The causes present, most serious first, each drawn as its own disc. */
	causes: ReadonlyArray<AttentionCause>;
	/** How many buildings share each cause under this marker. */
	counts: Readonly<Partial<Record<AttentionCause, number>>>;
}

/** Screen pixels a tile needs before every building that wants attention gets its own marker. */
const OWN_MARKER_ZOOM = 48;

/** Screen pixels between merged markers, about one per city block at street zoom. */
const MARKER_SPACING = 160;

/** The radius of a merged marker's discs. */
const MERGED_RADIUS = 8;

/** How far each further disc of a marker sits to the right of the one before, in radii. */
const DISC_STEP = 1.3;

/**
 * The markers for `buildings`. Close up each building that wants attention gets its own, at its
 * corner; further out they merge into one per square patch of tiles about `MARKER_SPACING` pixels
 * wide and anchored to the world, set on the flagged building nearest the patch's middle.
 */
export function attentionMarkers(camera: Camera, buildings: Iterable<Building>): AttentionMarker[] {
	let flagged: Array<{ building: Building; causes: AttentionCause[] }> = [];
	for (let building of buildings) {
		let causes = attentionCauses(building);
		if (causes.length > 0) flagged.push({ building, causes });
	}
	if (camera.zoom >= OWN_MARKER_ZOOM) {
		let radius = camera.zoom * 0.2;
		return flagged.map(({ building, causes }) => {
			let corner = worldToScreen(camera, { x: building.x + building.width, y: building.y });
			let inset = Math.min(2, camera.zoom * 0.1);
			let reach = radius * (1 + DISC_STEP * (causes.length - 1));
			return {
				x: corner.x - inset - reach,
				y: corner.y + inset + radius,
				radius,
				causes,
				counts: Object.fromEntries(causes.map((cause) => [cause, 1])),
			};
		});
	}
	let patch = 2 ** Math.ceil(Math.log2(MARKER_SPACING / camera.zoom));
	let patches = new Map<string, typeof flagged>();
	for (let entry of flagged) {
		let key = `${Math.floor(entry.building.x / patch)},${Math.floor(entry.building.y / patch)}`;
		let members = patches.get(key) ?? [];
		members.push(entry);
		patches.set(key, members);
	}
	return [...patches.values()].map((members) => {
		let middle = (building: Building) => ({
			x: building.x + building.width / 2,
			y: building.y + building.height / 2,
		});
		let centre = {
			x: members.reduce((sum, { building }) => sum + middle(building).x, 0) / members.length,
			y: members.reduce((sum, { building }) => sum + middle(building).y, 0) / members.length,
		};
		let distance = (building: Building) =>
			Math.hypot(middle(building).x - centre.x, middle(building).y - centre.y);
		let nearest = members.reduce((best, entry) =>
			distance(entry.building) < distance(best.building) ? entry : best,
		);
		let counts: Partial<Record<AttentionCause, number>> = {};
		for (let { causes } of members) {
			for (let cause of causes) counts[cause] = (counts[cause] ?? 0) + 1;
		}
		let at = worldToScreen(camera, middle(nearest.building));
		let causes = ATTENTION_CAUSES.filter((cause) => counts[cause] !== undefined);
		return { x: at.x, y: at.y, radius: MERGED_RADIUS, causes, counts };
	});
}

/** The colour of each cause's disc. */
export const CAUSE_COLORS: Readonly<Record<AttentionCause, string>> = {
	road: "#e03131",
	power: "#e8890c",
	water: "#1c7ed6",
};

/** The white glyph of a cause inside its disc: a road running off, a bolt, a drop. */
function glyph(
	context: CanvasRenderingContext2D,
	cause: AttentionCause,
	x: number,
	y: number,
	radius: number,
) {
	context.fillStyle = "#ffffff";
	context.strokeStyle = "#ffffff";
	let r = radius * 0.62;
	context.beginPath();
	if (cause === "road") {
		context.lineWidth = Math.max(1, radius * 0.16);
		context.moveTo(x - r * 0.25, y - r);
		context.lineTo(x - r * 0.75, y + r);
		context.moveTo(x + r * 0.25, y - r);
		context.lineTo(x + r * 0.75, y + r);
		context.stroke();
		context.fillRect(x - radius * 0.06, y - r * 0.55, radius * 0.12, r * 0.35);
		context.fillRect(x - radius * 0.06, y + r * 0.2, radius * 0.12, r * 0.35);
		return;
	}
	if (cause === "power") {
		context.moveTo(x + r * 0.2, y - r);
		context.lineTo(x - r * 0.55, y + r * 0.12);
		context.lineTo(x - r * 0.02, y + r * 0.12);
		context.lineTo(x - r * 0.2, y + r);
		context.lineTo(x + r * 0.55, y - r * 0.12);
		context.lineTo(x + r * 0.02, y - r * 0.12);
		context.closePath();
		context.fill();
		return;
	}
	context.moveTo(x, y - r);
	context.bezierCurveTo(x + r * 0.9, y + r * 0.05, x + r * 0.7, y + r, x, y + r);
	context.bezierCurveTo(x - r * 0.7, y + r, x - r * 0.9, y + r * 0.05, x, y - r);
	context.fill();
}

/**
 * Draws `markers`, each as a row of discs, one per cause with its glyph, the most serious first and
 * on top. Discs too small for a glyph keep their colour alone.
 */
export function drawAttention(
	context: CanvasRenderingContext2D,
	markers: ReadonlyArray<AttentionMarker>,
) {
	for (let marker of markers) {
		for (let index = marker.causes.length - 1; index >= 0; index--) {
			let cause = marker.causes[index]!;
			let x = marker.x + index * marker.radius * DISC_STEP;
			context.fillStyle = CAUSE_COLORS[cause];
			context.strokeStyle = "#ffffff";
			context.lineWidth = 1.5;
			context.beginPath();
			context.arc(x, marker.y, marker.radius, 0, Math.PI * 2);
			context.fill();
			context.stroke();
			if (marker.radius >= 5) glyph(context, cause, x, marker.y, marker.radius);
		}
	}
}

/** The marker drawn under `point`, in screen pixels, if any; the last drawn wins, as it is on top. */
export function markerAt(
	markers: ReadonlyArray<AttentionMarker>,
	point: { x: number; y: number },
): AttentionMarker | null {
	for (let index = markers.length - 1; index >= 0; index--) {
		let marker = markers[index]!;
		let slack = Math.max(marker.radius, 10);
		let width = marker.radius * DISC_STEP * (marker.causes.length - 1);
		if (
			point.x >= marker.x - slack &&
			point.x <= marker.x + width + slack &&
			Math.abs(point.y - marker.y) <= slack
		)
			return marker;
	}
	return null;
}

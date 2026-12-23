/**
 * The sanitation map view's drawing rules: each building coloured by where its sewage goes, as
 * the engine's daily sewerage reports it, and the sewer mains drawn over the streets they run
 * under, so a player sees at a glance which blocks are treated, untreated or on cesspits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Rect } from "~/app/services/simulation/geometry";
import type { RiverGrade, RiverReach } from "~/app/services/simulation/river-quality";
import type { BuildingSewerage, Sewerage } from "~/app/services/simulation/sewerage";
import type { UtilityLines } from "~/app/services/simulation/utility-networks";

import { DAY } from "~/app/services/simulation/calendar";
import { TERRAIN } from "~/app/services/simulation/catalog";

import type { Camera } from "./camera";
import type { WorldView } from "./view";

import { worldToScreen } from "./camera";
import { isSea } from "./relief";

/** How a building's sewage leaves it, as the view's legend names and colours it. */
export type SewageFate = "treated" | "untreated" | "cesspit" | "overflowing" | "none";

/** The river's water by grade, from clear blue-green to the brown of an open sewer. */
export const RIVER_GRADE_COLORS: Readonly<Record<RiverGrade, string>> = {
	good: "#2b9aa6",
	fair: "#8aa83a",
	poor: "#c98a2e",
	foul: "#7a4a2a",
};

/** The grades the legend lists, cleanest first. */
export const RIVER_GRADES: ReadonlyArray<RiverGrade> = ["good", "fair", "poor", "foul"];

/** The stretch of river holding column `x`, from the day's river report; null off the river. */
export function reachAt(view: WorldView, x: number): RiverReach | null {
	let reaches = view.diagnostics.riverQuality?.reaches ?? [];
	return reaches.find((reach) => x >= reach.from && x <= reach.to) ?? null;
}

/**
 * Tints the river's water in `area` by the grade of its stretch, so the sanitation view shows
 * where discharges foul it and how far downstream it takes to clear. The sea stays as drawn.
 */
export function drawRiverQuality(
	context: CanvasRenderingContext2D,
	camera: Camera,
	view: WorldView,
	area: Rect,
) {
	if (view.diagnostics.riverQuality == null) return;
	context.globalAlpha = 0.65;
	for (let x = area.x; x < area.x + area.width; x++) {
		let reach = reachAt(view, x);
		if (reach === null) continue;
		context.fillStyle = RIVER_GRADE_COLORS[reach.grade];
		for (let y = area.y; y < area.y + area.height; y++) {
			if (view.layers.terrain.get({ x, y }) !== TERRAIN.water || isSea(view, x, y)) continue;
			let at = worldToScreen(camera, { x, y });
			context.fillRect(at.x, at.y, camera.zoom + 0.5, camera.zoom + 0.5);
		}
	}
	context.globalAlpha = 1;
}

/**
 * Marks the river's water across columns `from` to `to`, the stretch a dredge would lift, so the
 * player sees what the drag covers before paying.
 */
export function drawDredgeSpan(
	context: CanvasRenderingContext2D,
	camera: Camera,
	view: WorldView,
	area: Rect,
	span: { from: number; to: number },
) {
	context.fillStyle = "rgba(245, 166, 35, 0.55)";
	let first = Math.max(area.x, Math.min(span.from, span.to));
	let last = Math.min(area.x + area.width - 1, Math.max(span.from, span.to));
	for (let x = first; x <= last; x++) {
		for (let y = area.y; y < area.y + area.height; y++) {
			if (view.layers.terrain.get({ x, y }) !== TERRAIN.water || isSea(view, x, y)) continue;
			let at = worldToScreen(camera, { x, y });
			context.fillRect(at.x, at.y, camera.zoom + 0.5, camera.zoom + 0.5);
		}
	}
}

/**
 * Stripes the river's water in every stretch a dredge is working, so the works read on the map
 * until the engine reports them done.
 */
export function drawDredgesUnderWay(
	context: CanvasRenderingContext2D,
	camera: Camera,
	view: WorldView,
	area: Rect,
) {
	if (view.riverDredging.length === 0) return;
	context.fillStyle = "rgba(122, 92, 48, 0.6)";
	for (let { columns } of view.riverDredging) {
		let first = Math.max(area.x, columns.from);
		let last = Math.min(area.x + area.width - 1, columns.to);
		for (let x = first; x <= last; x++) {
			for (let y = area.y; y < area.y + area.height; y++) {
				if ((x + y) % 4 >= 2) continue;
				if (view.layers.terrain.get({ x, y }) !== TERRAIN.water || isSea(view, x, y)) continue;
				let at = worldToScreen(camera, { x, y });
				context.fillRect(at.x, at.y, camera.zoom + 0.5, camera.zoom + 0.5);
			}
		}
	}
}

/** The colour of each fate, in the legend's order: good to bad, then buildings that make none. */
export const SEWAGE_COLORS: Readonly<Record<SewageFate, string>> = {
	treated: "#2f8f5b",
	untreated: "#d9822b",
	cesspit: "#b9a36b",
	overflowing: "#b3261e",
	none: "#8a9399",
};

/**
 * Whether the clock crossed into a new day between two minutes of the game's time: the engine
 * works the sewerage out once a day, so the view asks again exactly when it has changed.
 */
export function dayTurned(before: number, after: number): boolean {
	return Math.floor(after / DAY) > Math.floor(before / DAY);
}

/** The colour of sewer mains, the brown of the networks flyout's sewer group. */
const SEWER_LINE = "#6b4a2b";

/**
 * A building's fate from its sewerage entry. A share short of whole counts against it: a sewered
 * building only partly treated sends the rest raw, and a cesspit soaking away part overflows.
 */
export function sewageFate(entry: BuildingSewerage | undefined): SewageFate {
	if (entry === undefined || entry.wastewater === 0) return "none";
	let whole = entry.service >= 0.999;
	if (entry.sewered) return whole ? "treated" : "untreated";
	return whole ? "cesspit" : "overflowing";
}

/** How many buildings share each fate, for the legend's counts. */
export function sewageCounts(sewerage: Sewerage): Record<SewageFate, number> {
	let counts: Record<SewageFate, number> = {
		treated: 0,
		untreated: 0,
		cesspit: 0,
		overflowing: 0,
		none: 0,
	};
	for (let entry of Object.values(sewerage.buildings)) counts[sewageFate(entry)] += 1;
	return counts;
}

/** Draws every sewer main as a brown line along its run, thickening with the zoom. */
export function drawSewers(context: CanvasRenderingContext2D, camera: Camera, lines: UtilityLines) {
	let half = camera.zoom / 2;
	context.save();
	context.strokeStyle = SEWER_LINE;
	context.lineWidth = Math.max(1.5, Math.min(5, camera.zoom * 0.2));
	context.lineCap = "round";
	context.lineJoin = "round";
	context.beginPath();
	for (let segment of Object.values(lines.segments)) {
		let from = lines.nodes[segment.from];
		let to = lines.nodes[segment.to];
		if (from === undefined || to === undefined) continue;
		for (let [index, corner] of [from, ...segment.via, to].entries()) {
			let at = worldToScreen(camera, corner);
			if (index === 0) context.moveTo(at.x + half, at.y + half);
			else context.lineTo(at.x + half, at.y + half);
		}
	}
	context.stroke();
	context.restore();
}

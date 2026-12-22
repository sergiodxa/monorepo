/**
 * The sanitation map view's drawing rules: each building coloured by where its sewage goes, as
 * the engine's daily sewerage reports it, and the sewer mains drawn over the streets they run
 * under, so a player sees at a glance which blocks are treated, untreated or on cesspits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingSewerage, Sewerage } from "~/app/services/simulation/sewerage";
import type { UtilityLines } from "~/app/services/simulation/utility-networks";

import { DAY } from "~/app/services/simulation/calendar";

import type { Camera } from "./camera";

import { worldToScreen } from "./camera";

/** How a building's sewage leaves it, as the view's legend names and colours it. */
export type SewageFate = "treated" | "untreated" | "cesspit" | "overflowing" | "none";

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

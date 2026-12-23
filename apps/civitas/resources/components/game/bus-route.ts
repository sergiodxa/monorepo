/**
 * A bus line on the map: the junction a click snaps to, and the line the engine routed drawn
 * over its streets with a dot at each stop. The engine chooses the route and the stops; this
 * module only finds where they are and draws them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "~/app/services/simulation/geometry";
import type { Roads } from "~/app/services/simulation/road-graph";

import type { Camera } from "./camera";
import type { WorldView } from "./view";

import { worldToScreen } from "./camera";

/**
 * The road node nearest `point` within `reach` tiles, as the waypoint a click on the map means;
 * null when the click lands away from every junction and dead end.
 */
export function nearestNode(roads: Roads, point: Point, reach: number): string | null {
	let best: string | null = null;
	let bestDistance = reach * reach;
	for (let node of Object.values(roads.nodes)) {
		let dx = node.x - point.x;
		let dy = node.y - point.y;
		let distance = dx * dx + dy * dy;
		if (distance <= bestDistance) {
			best = node.id;
			bestDistance = distance;
		}
	}
	return best;
}

/**
 * The corners the route's segments pass in running order, each segment turned to continue from
 * where the last one ended. The first segment runs toward the node it shares with the second, so
 * a route reads from its first stop whichever way the engine stored its segments.
 */
export function routeCorners(roads: Roads, route: ReadonlyArray<string>): Point[] {
	let corners: Point[] = [];
	let at: string | null = null;
	for (let [index, id] of route.entries()) {
		let segment = roads.segments[id];
		if (segment === undefined) continue;
		let from = roads.nodes[segment.from];
		let to = roads.nodes[segment.to];
		if (from === undefined || to === undefined) continue;
		let forward = [from, ...segment.via, to].map(({ x, y }) => ({ x, y }));
		let reversed: boolean =
			at === null ? leadsAway(roads, route, index, segment.from) : at === segment.to;
		let run = reversed ? forward.reverse() : forward;
		corners.push(...(corners.length === 0 ? run : run.slice(1)));
		at = reversed ? segment.from : segment.to;
	}
	return corners;
}

/**
 * Whether the first segment must run toward `start`: true when `start` is the node it shares
 * with the next segment, so the route begins at its far end.
 */
function leadsAway(
	roads: Roads,
	route: ReadonlyArray<string>,
	index: number,
	start: string,
): boolean {
	let next = roads.segments[route[index + 1] ?? ""];
	return next !== undefined && (next.from === start || next.to === start);
}

/** Screen pixels between the route's line and a stop's ring, at the close zoom the art starts. */
const STOP_RING = 3;

/**
 * Draws `route` over its streets in `color`, dashed when `dashed` (a way back on other streets),
 * with a ring at each of `stops`; the line thickens with the zoom so it reads near and far.
 */
export function drawBusRoute(
	context: CanvasRenderingContext2D,
	camera: Camera,
	roads: Roads,
	line: {
		route: ReadonlyArray<string>;
		stops: ReadonlyArray<string>;
		color: string;
		dashed?: boolean;
	},
) {
	let corners = routeCorners(roads, line.route);
	if (corners.length < 2) return;
	let half = camera.zoom / 2;
	let width = Math.max(2, Math.min(8, camera.zoom * 0.35));
	context.save();
	context.lineJoin = "round";
	context.lineCap = "round";
	context.strokeStyle = line.color;
	context.lineWidth = width;
	context.setLineDash(line.dashed ? [width * 2.5, width * 1.5] : []);
	context.beginPath();
	for (let [index, corner] of corners.entries()) {
		let at = worldToScreen(camera, corner);
		if (index === 0) context.moveTo(at.x + half, at.y + half);
		else context.lineTo(at.x + half, at.y + half);
	}
	context.stroke();
	context.setLineDash([]);
	for (let id of line.stops) {
		let node = roads.nodes[id];
		if (node === undefined) continue;
		let at = worldToScreen(camera, node);
		context.beginPath();
		context.arc(at.x + half, at.y + half, width / 2 + STOP_RING, 0, Math.PI * 2);
		context.fillStyle = "#fff";
		context.fill();
		context.lineWidth = Math.max(1.5, width / 2);
		context.stroke();
	}
	context.restore();
}

/** The line being drawn, as the engine previewed it: its route, stops and slowed stretches. */
export interface BusLineDraft {
	/** The line the draft redraws, hidden while it is edited so only the new route shows. */
	replaces?: string | null;
	route: ReadonlyArray<string>;
	stops: ReadonlyArray<string>;
	segments: ReadonlyArray<{ id: string; congested: boolean }>;
}

/** One colour per line, in the order lines were drawn, so neighbouring lines tell apart. */
export const BUS_LINE_COLORS: ReadonlyArray<string> = [
	"#d6336c",
	"#1c7ed6",
	"#f08c00",
	"#2b8a3e",
	"#7048e8",
	"#0c8599",
	"#c2255c",
	"#5c940d",
];

/** The draft's colour, apart from every line's, and the red its slowed stretches show in. */
const DRAFT_COLOR = "#212529";
const CONGESTED_COLOR = "#e03131";

/** A line's colour by its place among the city's lines in the order they were drawn. */
export function busLineColor(view: Pick<WorldView, "busLines">, id: string): string {
	let ids = Object.keys(view.busLines).sort(byNumber);
	let index = Math.max(0, ids.indexOf(id));
	return BUS_LINE_COLORS[index % BUS_LINE_COLORS.length] ?? DRAFT_COLOR;
}

/** Orders "tl-<n>" ids by their number, so the tenth line follows the ninth. */
function byNumber(a: string, b: string): number {
	return Number(a.slice(3)) - Number(b.slice(3)) || a.localeCompare(b);
}

/**
 * Draws every line of the city in its colour, then the line being drawn on top, with the
 * stretches where traffic slows its buses in red, so the player sees where it would crawl.
 */
export function drawBusLines(
	context: CanvasRenderingContext2D,
	camera: Camera,
	view: Pick<WorldView, "busLines" | "roads">,
	draft: BusLineDraft | null,
) {
	for (let line of Object.values(view.busLines)) {
		if (line.id === draft?.replaces) continue;
		drawBusRoute(context, camera, view.roads, { ...line, color: busLineColor(view, line.id) });
	}
	if (draft === null) return;
	drawBusRoute(context, camera, view.roads, { ...draft, color: DRAFT_COLOR });
	for (let segment of draft.segments) {
		if (!segment.congested) continue;
		drawBusRoute(context, camera, view.roads, {
			route: [segment.id],
			stops: [],
			color: CONGESTED_COLOR,
		});
	}
}

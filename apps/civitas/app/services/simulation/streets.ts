/**
 * Street numbers and names. Every road segment carries its street's permanent number, given by
 * direction and position as in Bogotá ("EO5", "NS10A"), and the name a player gave its stretch;
 * tracing hands both on to the segments a road change makes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";
import type { RoadNode, RoadSegment, Roads } from "./road-graph";
import type { StreetKind, StreetNameList } from "./street-names/types";
import type { Territory } from "./types";
import type { World } from "./world";

import { compareIds } from "./graph";
import { STREET_NAME_LISTS } from "./street-names";

/**
 * Tiles between consecutive street numbers: 70 m, the shortest block a grid lays, so a grid's
 * streets take mostly consecutive numbers and a street closer to a numbered one takes a letter.
 */
export const STREET_BAND_TILES = 7;

/** The longest name a stretch takes, so labels and panels stay readable. */
export const STREET_NAME_LENGTH = 60;

/** Which way a street runs: north–south, or east–west. */
export type StreetAxis = "ns" | "eo";

/** A street number read back from its label: axis, number and letter ("" when it has none). */
export interface StreetNumber {
	axis: StreetAxis;
	number: number;
	letter: string;
}

/** The road kind, for names and their wording, that each road design takes. */
const KIND_OF_DESIGN: Readonly<Record<string, StreetKind>> = {
	"street-2": "street",
	"avenue-4": "avenue",
	"arterial-6": "arterial",
	"motorway-6": "highway",
	"motorway-8": "freeway",
};

/** The letters a street takes after its number when the number is already another's. */
const LETTERS = "abcdefghijklmnopqrstuvwxyz";

/**
 * Reads a street label ("eo-5", "ns-10a") into its parts; null for anything else, so a label from
 * a later version reads as no number rather than a wrong one.
 */
export function parseStreet(label: string): StreetNumber | null {
	let match = /^(ns|eo)-(\d+)([a-z]*)$/.exec(label);
	if (match === null) return null;
	return { axis: match[1] as StreetAxis, number: Number(match[2]), letter: match[3] ?? "" };
}

/**
 * How reports name a segment's street: its stretch's name, or its number as players read it
 * ("EO5", "NS10A").
 */
export function streetLabel(segment: Pick<RoadSegment, "street" | "name">): string {
	if (segment.name !== undefined) return segment.name;
	let number = parseStreet(segment.street);
	if (number === null) return segment.street;
	return `${number.axis.toUpperCase()}${number.number}${number.letter.toUpperCase()}`;
}

/** The road kind a segment's design names it as; any design without one reads as a street. */
export function streetKindOf(design: string): StreetKind {
	return KIND_OF_DESIGN[design] ?? "street";
}

/**
 * The segments a selection of `id` covers: those of its street sharing its name, or the whole
 * numbered street when its stretch has none. Empty for a segment that is not there.
 */
export function streetStretch(roads: Roads, id: string): string[] {
	let segment = roads.segments[id];
	if (segment === undefined) return [];
	return Object.values(roads.segments)
		.filter((other) => other.street === segment.street && other.name === segment.name)
		.map((other) => other.id);
}

/**
 * The country's street names for `world`, from the first country among its municipality's
 * territories; null where that country has no list, so the game offers no suggestion there.
 */
export function streetNamesOf(world: World): StreetNameList | null {
	return streetNamesFor(world.data.territories, world.municipality);
}

/**
 * The country's street names for the territory `municipality`, read from a saved world's
 * `territories`, so a page holding only a snapshot finds the same list the engine does.
 */
export function streetNamesFor(
	territories: Readonly<Record<string, Territory>>,
	municipality: string,
): StreetNameList | null {
	let territory = territories[municipality];
	while (territory !== undefined && territory.kind !== "country") {
		territory = territory.parent === null ? undefined : territories[territory.parent];
	}
	if (territory === undefined) return null;
	return STREET_NAME_LISTS[territory.id.replace(/^t-/, "")] ?? null;
}

/**
 * A name for a street of `kind` that no stretch of the city uses yet: groups that suit the kind
 * come first, in the list's order, and each `attempt` gives the next one, wrapping around.
 * Null when every name is used.
 */
export function suggestStreetName(
	roads: Roads,
	list: StreetNameList,
	kind: StreetKind,
	attempt = 0,
): string | null {
	let used = new Set<string>();
	for (let segment of Object.values(roads.segments)) {
		if (segment.name !== undefined) used.add(segment.name);
	}
	let rank = (prefer: ReadonlyArray<StreetKind>) => {
		let index = prefer.indexOf(kind);
		return index === -1 ? prefer.length + 1_000 : index;
	};
	let groups = [...list.groups].sort((a, b) => rank(a.prefer) - rank(b.prefer));
	let names = groups.flatMap((group) => group.names).filter((name) => !used.has(name));
	if (names.length === 0) return null;
	return names[Math.max(0, Math.floor(attempt)) % names.length] ?? null;
}

/** One end of a segment at a node: the segment and the unit step it leaves the node by. */
interface SegmentEnd {
	segment: RoadSegment;
	step: Point;
}

/**
 * Numbers every segment without a street: segments joined straight through a junction along
 * the same axis are one street, which takes a numbered neighbour's number and name; a street
 * with none takes the number of its row or column, or a new one from its position.
 */
export function numberStreets(roads: Roads): void {
	let segments = Object.values(roads.segments).sort((a, b) => compareIds(a.id, b.id));
	let unnumbered = segments.filter((segment) => !isNumbered(segment));
	if (unnumbered.length === 0) return;
	let touched = new Set(unnumbered.flatMap((segment) => [segment.from, segment.to]));
	let near = segments.filter((segment) => touched.has(segment.from) || touched.has(segment.to));
	let axes = new Map(near.map((segment) => [segment.id, axisOf(roads.nodes, segment)]));
	let straight = straightNeighbours(roads, near, axes);
	let used = new Set<string>();
	let lines = new Map<string, string>();
	for (let segment of segments) {
		if (!isNumbered(segment)) continue;
		used.add(segment.street);
		let line = straightLine(roads.nodes, segment);
		if (line !== null && !lines.has(line)) lines.set(line, segment.street);
	}
	for (let group of unnumberedGroups(unnumbered, straight)) {
		let first = group[0];
		if (first === undefined) continue;
		let axis = axes.get(first.id) ?? "eo";
		let neighbour = numberedNeighbour(group, straight);
		let line =
			straightLine(roads.nodes, first) ?? `${axis}:${coordinateOf(roads.nodes, first, axis)}`;
		let street = neighbour?.street ?? lines.get(line) ?? freeNumber(used, axis, roads.nodes, first);
		used.add(street);
		if (!lines.has(line)) lines.set(line, street);
		for (let segment of group) {
			segment.street = street;
			if (neighbour?.name === undefined) delete segment.name;
			else segment.name = neighbour.name;
		}
	}
}

/** Whether a segment already carries a street number. */
function isNumbered(segment: RoadSegment): boolean {
	return typeof segment.street === "string" && segment.street !== "";
}

/** The points a segment passes: its two nodes and every turn between them. */
function pointsOf(nodes: Readonly<Record<string, RoadNode>>, segment: RoadSegment): Point[] {
	let from = nodes[segment.from];
	let to = nodes[segment.to];
	return [...(from === undefined ? [] : [from]), ...segment.via, ...(to === undefined ? [] : [to])];
}

/** The axis a segment runs along: the longer of its extents, east–west on a tie. */
function axisOf(nodes: Readonly<Record<string, RoadNode>>, segment: RoadSegment): StreetAxis {
	let points = pointsOf(nodes, segment);
	let xs = points.map((point) => point.x);
	let ys = points.map((point) => point.y);
	let width = Math.max(...xs) - Math.min(...xs);
	let height = Math.max(...ys) - Math.min(...ys);
	return height > width ? "ns" : "eo";
}

/** The row an east–west segment lies on, or the column of a north–south one. */
function coordinateOf(
	nodes: Readonly<Record<string, RoadNode>>,
	segment: RoadSegment,
	axis: StreetAxis,
): number {
	let start = nodes[segment.from] ?? nodes[segment.to];
	if (start === undefined) return 0;
	return axis === "eo" ? start.y : start.x;
}

/** The row or column key of a segment lying wholly on one; null for one that bends. */
function straightLine(
	nodes: Readonly<Record<string, RoadNode>>,
	segment: RoadSegment,
): string | null {
	let from = nodes[segment.from];
	let to = nodes[segment.to];
	if (from === undefined || to === undefined || segment.via.length > 0) return null;
	if (from.y === to.y && from.x !== to.x) return `eo:${from.y}`;
	if (from.x === to.x && from.y !== to.y) return `ns:${from.x}`;
	return null;
}

/**
 * The first free number for a new street at `segment`'s position: one every band of rows or
 * columns from the map's north or west edge, with a letter when another street has it.
 */
function freeNumber(
	used: ReadonlySet<string>,
	axis: StreetAxis,
	nodes: Readonly<Record<string, RoadNode>>,
	segment: RoadSegment,
): string {
	let base = `${axis}-${Math.floor(coordinateOf(nodes, segment, axis) / STREET_BAND_TILES) + 1}`;
	if (!used.has(base)) return base;
	for (let suffix = 1; ; suffix++) {
		let letters = lettersFor(suffix);
		if (!used.has(base + letters)) return base + letters;
	}
}

/** The `index`th letter suffix, counting from 1: a … z, then aa, ab and on. */
function lettersFor(index: number): string {
	let letters = "";
	for (let rest = index; rest > 0; rest = Math.floor((rest - 1) / LETTERS.length)) {
		letters = LETTERS[(rest - 1) % LETTERS.length] + letters;
	}
	return letters;
}

/**
 * Each segment's neighbours straight through a node: the segment leaving the node the opposite
 * way, along the same axis as both.
 */
function straightNeighbours(
	roads: Roads,
	segments: ReadonlyArray<RoadSegment>,
	axes: ReadonlyMap<string, StreetAxis>,
): Map<string, RoadSegment[]> {
	let ends = new Map<string, SegmentEnd[]>();
	let add = (node: string, segment: RoadSegment, toward: Point | undefined) => {
		let at = roads.nodes[node];
		if (at === undefined || toward === undefined) return;
		let step = { x: Math.sign(toward.x - at.x), y: Math.sign(toward.y - at.y) };
		ends.set(node, [...(ends.get(node) ?? []), { segment, step }]);
	};
	for (let segment of segments) {
		add(segment.from, segment, segment.via[0] ?? roads.nodes[segment.to]);
		add(segment.to, segment, segment.via.at(-1) ?? roads.nodes[segment.from]);
	}
	let straight = new Map<string, RoadSegment[]>();
	for (let atNode of ends.values()) {
		for (let end of atNode) {
			let axis = axes.get(end.segment.id);
			if (axis !== (end.step.y === 0 ? "eo" : "ns") || end.step.x * end.step.y !== 0) continue;
			for (let other of atNode) {
				if (other.segment === end.segment || axes.get(other.segment.id) !== axis) continue;
				if (other.step.x !== -end.step.x || other.step.y !== -end.step.y) continue;
				straight.set(end.segment.id, [...(straight.get(end.segment.id) ?? []), other.segment]);
			}
		}
	}
	return straight;
}

/** Unnumbered segments joined straight through junctions, each group in id order. */
function unnumberedGroups(
	unnumbered: ReadonlyArray<RoadSegment>,
	straight: ReadonlyMap<string, RoadSegment[]>,
): RoadSegment[][] {
	let seen = new Set<string>();
	let groups: RoadSegment[][] = [];
	for (let segment of unnumbered) {
		if (seen.has(segment.id)) continue;
		let group: RoadSegment[] = [];
		let queue = [segment];
		seen.add(segment.id);
		for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
			group.push(next);
			for (let other of straight.get(next.id) ?? []) {
				if (isNumbered(other) || seen.has(other.id)) continue;
				seen.add(other.id);
				queue.push(other);
			}
		}
		groups.push(group.sort((a, b) => compareIds(a.id, b.id)));
	}
	return groups;
}

/** The lowest-id numbered segment straight through from any of `group`'s segments. */
function numberedNeighbour(
	group: ReadonlyArray<RoadSegment>,
	straight: ReadonlyMap<string, RoadSegment[]>,
): RoadSegment | undefined {
	let best: RoadSegment | undefined;
	for (let segment of group) {
		for (let other of straight.get(segment.id) ?? []) {
			if (!isNumbered(other)) continue;
			if (best === undefined || compareIds(other.id, best.id) < 0) best = other;
		}
	}
	return best;
}

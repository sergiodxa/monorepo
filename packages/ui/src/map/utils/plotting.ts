/**
 * Arithmetic for charts drawn without a basemap: an equirectangular projection corrected for
 * the latitude it is centred on, the box that fits a set of points, and a placement for pins
 * and labels that keeps neighbours from covering each other. Server and browser share it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A point on Earth as `[longitude, latitude]` in degrees, the GeoJSON order. */
export type PlotPoint = readonly [longitude: number, latitude: number];

/** The part of the globe a chart covers, in degrees. */
export interface PlotBounds {
	west: number;
	east: number;
	south: number;
	north: number;
}

/** A projection onto a sheet `width` units wide, with the height its bounds call for. */
export interface Projection {
	width: number;
	height: number;
	/** The sheet coordinates of a longitude and latitude, `y` growing southwards. */
	project: (point: PlotPoint) => [x: number, y: number];
}

/** Rounds a coordinate to one decimal, which keeps the markup short and stable. */
export function roundPlot(value: number): number {
	return Math.round(value * 10) / 10;
}

/**
 * Projects `bounds` onto a sheet `width` units wide. A degree of latitude is drawn longer than
 * a degree of longitude by one over the cosine of the middle latitude, so shapes keep their
 * proportions near the chart's centre at any latitude.
 *
 * @example createProjection({ west: -20, east: 150, south: 30, north: 68 }, 1000).height; // 345.6
 */
export function createProjection(bounds: PlotBounds, width: number): Projection {
	let middle = ((bounds.north + bounds.south) / 2) * (Math.PI / 180);
	let stretch = 1 / Math.max(Math.cos(middle), 0.1);
	let scale = width / Math.max(bounds.east - bounds.west, 1e-6);
	let height = roundPlot((bounds.north - bounds.south) * scale * stretch);
	return {
		width,
		height,
		project: ([lng, lat]) => [
			roundPlot((lng - bounds.west) * scale),
			roundPlot((bounds.north - lat) * scale * stretch),
		],
	};
}

/**
 * The bounds that hold every point, widened to at least `minimumSpan` degrees each way so a
 * single point or a line of points still draws a sheet.
 */
export function fitBounds(points: readonly PlotPoint[], minimumSpan = 0.05): PlotBounds {
	let lngs = points.map((point) => point[0]);
	let lats = points.map((point) => point[1]);
	let west = Math.min(...lngs);
	let east = Math.max(...lngs);
	let south = Math.min(...lats);
	let north = Math.max(...lats);
	let padLng = Math.max(0, minimumSpan - (east - west)) / 2;
	let padLat = Math.max(0, minimumSpan - (north - south)) / 2;
	return { west: west - padLng, east: east + padLng, south: south - padLat, north: north + padLat };
}

/** One pin to place: where it falls on the sheet and how wide its label runs. */
export interface PinInput {
	x: number;
	y: number;
	labelWidth: number;
}

/** Where a pin and its label are drawn once placed. */
export interface PinPlacement {
	/** The pin's centre, moved off a neighbour it would cover. */
	x: number;
	y: number;
	/** Whether the pin moved away from its true point, which then wants a tether drawn to it. */
	moved: boolean;
	/** The label's anchor point and which way its text runs from it. */
	labelX: number;
	labelY: number;
	anchor: "start" | "end";
	/** Whether the label moved off the pin's own line, which then wants a leader drawn to it. */
	shifted: boolean;
}

/** Sizes the placement works with, in sheet units. */
export interface PlacementOptions {
	/** The pin's radius. */
	radius: number;
	/** The height of a label's line. */
	lineHeight: number;
	/** The sheet's width, which decides which side of a pin its label runs to. */
	width: number;
	/** The sheet's height; with the width, it bounds where a label may go. */
	height?: number;
	/** The gap between a pin's edge and its label. */
	gap?: number;
}

/** An axis-aligned box on the sheet. */
interface Box {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

/** Whether two boxes overlap by more than a hair. */
function overlaps(a: Box, b: Box): boolean {
	return (
		a.left < b.right - 0.5 &&
		b.left < a.right - 0.5 &&
		a.top < b.bottom - 0.5 &&
		b.top < a.bottom - 0.5
	);
}

/** Pushes pins that cover each other apart until each stands clear, in a few relaxation passes. */
function spreadPins(pins: readonly PinInput[], radius: number): [number, number][] {
	let points = pins.map((pin): [number, number] => [pin.x, pin.y]);
	let clearance = radius * 2 + 2;
	for (let pass = 0; pass < 60; pass += 1) {
		let settled = true;
		for (let a = 0; a < points.length; a += 1) {
			for (let b = a + 1; b < points.length; b += 1) {
				let [ax, ay] = points[a]!;
				let [bx, by] = points[b]!;
				let dx = bx - ax;
				let dy = by - ay;
				let distance = Math.hypot(dx, dy);
				if (distance >= clearance) continue;
				settled = false;
				let angle = distance < 0.01 ? (Math.PI * 2 * b) / points.length : Math.atan2(dy, dx);
				let push = (clearance - distance) / 2;
				points[a] = [ax - Math.cos(angle) * push, ay - Math.sin(angle) * push];
				points[b] = [bx + Math.cos(angle) * push, by + Math.sin(angle) * push];
			}
		}
		if (settled) break;
	}
	return points.map(([x, y]) => [roundPlot(x), roundPlot(y)]);
}

/**
 * Places every pin and its label so none covers another: pins that overlap are pushed apart,
 * then each label, taken from the top of the sheet down, runs away from the nearer edge and
 * steps a line down or up, or to the pin's other side, until it clears every pin and label
 * and stays on the sheet.
 *
 * @param pins The pins in drawing order, at their true points.
 * @returns One placement per pin, in the same order.
 */
export function placePins(pins: readonly PinInput[], options: PlacementOptions): PinPlacement[] {
	let { lineHeight, radius, width } = options;
	let height = options.height ?? Number.POSITIVE_INFINITY;
	let gap = options.gap ?? 5;
	let centres = spreadPins(pins, radius);
	let pinBoxes: Box[] = centres.map(([x, y]) => ({
		left: x - radius,
		right: x + radius,
		top: y - radius,
		bottom: y + radius,
	}));
	let labelBoxes: Box[] = [];
	let placements: PinPlacement[] = Array.from({ length: pins.length });
	let order = pins.map((_, index) => index).sort((a, b) => centres[a]![1] - centres[b]![1]);
	for (let index of order) {
		let pin = pins[index]!;
		let [x, y] = centres[index]!;
		let preferred: "start" | "end" = x > width / 2 ? "end" : "start";
		let sides = [preferred, preferred === "start" ? "end" : "start"] as const;
		let steps = [0, 1, -1, 2, -2, 3, -3];
		let chosen: { anchor: "start" | "end"; dy: number; box: Box } | undefined;
		for (let step of steps) {
			for (let anchor of sides) {
				let dy = step * lineHeight;
				let left = anchor === "start" ? x + radius + gap : x - radius - gap - pin.labelWidth;
				let box: Box = {
					left,
					right: left + pin.labelWidth,
					top: y + dy - lineHeight / 2,
					bottom: y + dy + lineHeight / 2,
				};
				let outside = box.left < 0 || box.right > width || box.top < 0 || box.bottom > height;
				let blocked =
					outside ||
					labelBoxes.some((other) => overlaps(box, other)) ||
					pinBoxes.some((other, otherIndex) => otherIndex !== index && overlaps(box, other));
				if (!blocked) {
					chosen = { anchor, dy, box };
					break;
				}
			}
			if (chosen !== undefined) break;
		}
		let anchor = chosen?.anchor ?? preferred;
		let dy = chosen?.dy ?? 0;
		let labelX = anchor === "start" ? x + radius + gap : x - radius - gap;
		labelBoxes.push(
			chosen?.box ?? {
				left: anchor === "start" ? labelX : labelX - pin.labelWidth,
				right: anchor === "start" ? labelX + pin.labelWidth : labelX,
				top: y - lineHeight / 2,
				bottom: y + lineHeight / 2,
			},
		);
		placements[index] = {
			x,
			y,
			moved: Math.hypot(x - pin.x, y - pin.y) > 0.5,
			labelX: roundPlot(labelX),
			labelY: roundPlot(y + dy),
			anchor,
			shifted: dy !== 0,
		};
	}
	return placements;
}

/**
 * Estimates how wide a label set in a monospace face runs, from its characters, since a
 * server render has no text metrics; 0.62em per character covers common monospace faces.
 */
export function estimateLabelWidth(text: string, fontSize: number): number {
	return roundPlot(text.length * fontSize * 0.62);
}

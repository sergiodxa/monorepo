/**
 * A map of notes and the links between them: each note a round node that links to its page,
 * each link a dotted path. Positions come from the caller or from a deterministic layout that
 * pulls linked notes together, so the same notes draw the same map on every request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";

/** Container the graph names, so its labels grow when the drawing is scaled down to a phone. */
const CONTAINER_NAME = "ui-link-graph";

/** The drawing's width in its own units when `width` is omitted. */
const DEFAULT_WIDTH = 600;

/** The drawing's height in its own units when `height` is omitted. */
const DEFAULT_HEIGHT = 360;

/** A node's radius in the drawing's units; its focus ring sits 8 units outside it. */
const NODE_RADIUS = 18;

/** Colour that hides a link where a label or a faded node sits over it. */
const HALO_COLOR = "var(--ui-link-graph-label-halo, var(--ui-bg))";

/** How strongly a faded node's parts draw. */
const FADED_OPACITY = "var(--ui-link-graph-faded-opacity, 0.3)";

/** Space the layout keeps between a node's centre and the drawing's sides, for its label. */
const SIDE_PAD = 72;

/** Space the layout keeps above the topmost node. */
const TOP_PAD = 32;

/** Space the layout keeps under the lowest node, for its two-line label. */
const BOTTOM_PAD = 64;

/** Steps the force layout runs; enough for a few dozen notes to settle. */
const LAYOUT_STEPS = 300;

/** The room a node's two-line label needs, in the drawing's units, at its phone size. */
const LABEL_BOX = { width: 150, height: 60 };

/** A label longer than this many characters breaks onto two lines at the word nearest its middle. */
const LABEL_WRAP = 14;

/**
 * Prop types for {@link LinkGraph} and its compound parts.
 */
export namespace LinkGraph {
	/** A place in the drawing, in its own units, from its top-start corner. */
	export interface Point {
		x: number;
		y: number;
	}

	/** One link between two notes, by the ids `idOf` gives them; direction is not drawn. */
	export interface Link {
		from: string;
		to: string;
	}

	/**
	 * The custom properties the graph reads, set on it through `mix` or `style`. Each one falls
	 * back to the default look, so a caller sets only what it changes.
	 */
	export interface CustomProperties {
		/** The drawing's background. */
		"--ui-link-graph-bg"?: string;
		/** A link's colour. */
		"--ui-link-graph-edge-color"?: string;
		/** A link's width in the drawing's units; 3 by default. */
		"--ui-link-graph-edge-width"?: string;
		/** A link's dash pattern; `1 7` (round dots) by default, `none` for a solid line. */
		"--ui-link-graph-edge-dasharray"?: string;
		/** A node's fill. */
		"--ui-link-graph-node-bg"?: string;
		/** A node's outline colour. */
		"--ui-link-graph-node-border-color"?: string;
		/** The dashed ring around a hovered, focused or current node. */
		"--ui-link-graph-ring-color"?: string;
		/** A label's text colour. */
		"--ui-link-graph-label-fg"?: string;
		/** A label's typeface. */
		"--ui-link-graph-label-font-family"?: string;
		/** A label's size in the drawing's units; 15px, or 22px on a narrow graph. */
		"--ui-link-graph-label-font-size"?: string;
		/** What hides a link behind a label or a faded node; the page colour. */
		"--ui-link-graph-label-halo"?: string;
		/** A faded node's opacity. */
		"--ui-link-graph-faded-opacity"?: string;
	}

	/**
	 * Every native `<div>` attribute, plus the notes, their links and how to draw each note.
	 * `aria-label` names the map; `role` is `group` by default.
	 *
	 * @template T The caller's note record.
	 */
	export interface Props<T> extends Omit<TagProps<"div">, "children"> {
		items: readonly T[];
		links: readonly Link[];
		/** The id a note's links refer to it by. */
		idOf: (item: T) => string;
		/** Where a note sits; a note it gives no point is placed by the layout. */
		positionOf?: (item: T) => Point | undefined;
		/** @default 600 */
		width?: number;
		/** @default 360 */
		height?: number;
		/** Draws one note as a {@link LinkGraph.Node}. */
		children: (item: T, index: number) => RemixNode;
	}

	/** Every native `<a>` attribute, plus whether the node fades back; holds its glyph and label. */
	export type NodeProps = TagProps<"a"> & {
		/** Fades the node, such as a note outside the chosen filter. */
		faded?: boolean;
	};

	/** Every native `<div>` attribute; holds a small glyph drawn inside the node. */
	export interface GlyphProps extends TagProps<"div"> {}

	/** Every native `<text>` attribute; its children are the note's title as a string. */
	export interface LabelProps extends Omit<TagProps<"text">, "children"> {
		children: string;
	}
}

/**
 * Renders the map as a group holding one scalable SVG drawing: every link as a dotted curve
 * under the nodes, and every note drawn by `children` at its place. Links naming an id not in
 * `items` are left out, and two links between the same notes draw once.
 *
 * @template T The caller's note record.
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the map.
 * @example
 * <LinkGraph items={notes} links={links} idOf={(note) => note.slug} aria-label="Notes and their links">
 * 	{(note) => (
 * 		<LinkGraph.Node href={`/garden/${note.slug}`}>
 * 			<LinkGraph.Label>{note.title}</LinkGraph.Label>
 * 		</LinkGraph.Node>
 * 	)}
 * </LinkGraph>
 */
export function LinkGraph<T>(handle: Handle<LinkGraph.Props<T>>) {
	return () => {
		let { children, height, idOf, items, links, mix, positionOf, width, ...rest } = handle.props;
		let w = width ?? DEFAULT_WIDTH;
		let h = height ?? DEFAULT_HEIGHT;
		let ids = items.map(idOf);
		let fixed = new Map<string, LinkGraph.Point>();
		if (positionOf) {
			items.forEach((item, index) => {
				let point = positionOf(item);
				if (point) fixed.set(ids[index]!, point);
			});
		}
		let edges = uniqueEdges(ids, links);
		let places = layoutGraph(ids, edges, fixed, w, h);

		return (
			<div
				role="group"
				data-slot="link-graph"
				{...rest}
				mix={mergeMix(
					[
						container(CONTAINER_NAME, "inline-size"),
						raw({
							minInlineSize: "0",
							"--ui-link-graph-default-label-size": "15px",
							[`@container ${CONTAINER_NAME} (width < 36rem)`]: {
								"& svg": { "--ui-link-graph-default-label-size": "22px" },
							},
						}),
					],
					mix,
				)}
			>
				<svg
					viewBox={`0 0 ${w} ${h}`}
					data-slot="link-graph-drawing"
					mix={[
						raw({
							display: "block",
							inlineSize: "100%",
							blockSize: "auto",
							overflow: "visible",
							background: "var(--ui-link-graph-bg, transparent)",
						}),
					]}
				>
					<g data-slot="link-graph-edges" aria-hidden="true">
						{edges.map(([from, to]) => (
							<path
								key={`${from}->${to}`}
								d={edgePath(places.get(from)!, places.get(to)!)}
								fill="none"
								stroke-linecap="round"
								mix={[
									raw({
										stroke: "var(--ui-link-graph-edge-color, var(--ui-neutral-border-strong))",
										strokeWidth: "var(--ui-link-graph-edge-width, 3)",
										strokeDasharray: "var(--ui-link-graph-edge-dasharray, 1 7)",
									}),
								]}
							/>
						))}
					</g>
					{items.map((item, index) => {
						let place = places.get(ids[index]!)!;
						return (
							<g
								key={ids[index]}
								data-slot="link-graph-place"
								transform={`translate(${round(place.x)} ${round(place.y)})`}
							>
								{children(item, index)}
							</g>
						);
					})}
				</svg>
			</div>
		);
	};
}

/**
 * One note as a link: a round node with a dashed ring that shows on hover, on focus and while
 * `aria-current` marks the note being read. Its children are a {@link LinkGraph.Glyph} and a
 * {@link LinkGraph.Label}, whose text names the link.
 *
 * @param handle Runtime handle carrying the SVG `<a>`'s props.
 * @returns The render function producing the node.
 * @example
 * <LinkGraph.Node href="/garden/index-cards" aria-current="page">
 * 	<LinkGraph.Label>Index cards</LinkGraph.Label>
 * </LinkGraph.Node>
 */
LinkGraph.Node = function LinkGraphNode(handle: Handle<LinkGraph.NodeProps>) {
	return () => {
		let { children, faded, mix, ...rest } = handle.props;
		return (
			<a
				data-slot="link-graph-node"
				{...rest}
				data-faded={faded ? "" : undefined}
				mix={mergeMix(
					[
						raw({
							outline: "none",
							cursor: "pointer",
							/**
							 * A veil of the page colour over the opaque node, and letters fading inside a solid
							 * halo, keep the links behind a faded node hidden.
							 */
							"&[data-faded] > [data-link-graph-part=ring]": { strokeOpacity: FADED_OPACITY },
							"&[data-faded] > [data-link-graph-part=label]": { fillOpacity: FADED_OPACITY },
							"& [data-slot='link-graph-ring']": { opacity: "0" },
							"&:is(:hover, :focus-visible, [aria-current]:not([aria-current='false'])) [data-slot='link-graph-ring']":
								{ opacity: "1" },
							"&:hover [data-slot='link-graph-label']": { textDecoration: "underline" },
						}),
					],
					mix,
				)}
			>
				<circle
					data-slot="link-graph-ring"
					data-link-graph-part="ring"
					r={String(NODE_RADIUS + 8)}
					fill="none"
					stroke-width="3"
					stroke-dasharray="5 4"
					mix={[raw({ stroke: "var(--ui-link-graph-ring-color, var(--ui-brand-ring))" })]}
				/>
				<circle
					data-slot="link-graph-dot"
					r={String(NODE_RADIUS)}
					stroke-width="2"
					mix={[
						raw({
							fill: "var(--ui-link-graph-node-bg, var(--ui-surface-raised, var(--ui-bg)))",
							stroke: "var(--ui-link-graph-node-border-color, var(--ui-brand-bg-solid))",
						}),
					]}
				/>
				{children}
				{faded ? (
					<circle
						data-link-graph-part="veil"
						r={String(NODE_RADIUS + 1)}
						mix={[
							raw({
								fill: HALO_COLOR,
								opacity: `calc(1 - ${FADED_OPACITY})`,
								pointerEvents: "none",
							}),
						]}
					/>
				) : null}
			</a>
		);
	};
};

/**
 * A small glyph centred in the node, such as a `GrowthStage` drawn without its label; it is
 * HTML set inside the drawing, 22 units square.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the glyph's frame.
 * @example
 * <LinkGraph.Glyph><GrowthStage stage="budding" variant="plain" aria-label="Budding" /></LinkGraph.Glyph>
 */
LinkGraph.Glyph = function LinkGraphGlyph(handle: Handle<LinkGraph.GlyphProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<foreignObject x="-11" y="-11" width="22" height="22">
				<div
					data-slot="link-graph-glyph"
					{...rest}
					mix={mergeMix(
						[
							raw({
								display: "grid",
								placeItems: "center",
								inlineSize: "22px",
								blockSize: "22px",
								fontSize: "17.6px",
								lineHeight: "1",
								color: "var(--ui-link-graph-label-fg, var(--ui-neutral-fg-emphasis))",
							}),
						],
						mix,
					)}
				/>
			</foreignObject>
		);
	};
};

/**
 * The note's title under its node, broken onto two lines when it runs long, over a halo of the
 * page colour that keeps it legible where a link passes behind it.
 *
 * @param handle Runtime handle carrying the SVG `<text>`'s props.
 * @returns The render function producing the label.
 * @example <LinkGraph.Label>Spaced practice</LinkGraph.Label>
 */
LinkGraph.Label = function LinkGraphLabel(handle: Handle<LinkGraph.LabelProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let lines = splitLabel(children);
		return (
			<text
				data-slot="link-graph-label"
				y={String(NODE_RADIUS + 18)}
				text-anchor="middle"
				{...rest}
				data-link-graph-part="label"
				mix={mergeMix(
					[
						raw({
							fill: "var(--ui-link-graph-label-fg, var(--ui-neutral-fg-emphasis))",
							fontFamily: "var(--ui-link-graph-label-font-family, inherit)",
							fontSize:
								"var(--ui-link-graph-label-font-size, var(--ui-link-graph-default-label-size, 15px))",
							fontWeight: "500",
							paintOrder: "stroke",
							stroke: HALO_COLOR,
							strokeWidth: "5px",
							strokeLinejoin: "round",
						}),
					],
					mix,
				)}
			>
				{lines.map((line, index) => (
					<tspan x="0" dy={index === 0 ? "0" : "1.2em"}>
						{line}
					</tspan>
				))}
			</text>
		);
	};
};

/**
 * Breaks a title longer than {@link LABEL_WRAP} characters at the space nearest its middle, so
 * a label stays about as wide as two nodes.
 *
 * @returns One or two lines.
 */
function splitLabel(text: string): string[] {
	if (text.length <= LABEL_WRAP || !text.includes(" ")) return [text];
	let middle = text.length / 2;
	let best = -1;
	for (let index = 0; index < text.length; index++) {
		if (
			text[index] === " " &&
			(best === -1 || Math.abs(index - middle) < Math.abs(best - middle))
		) {
			best = index;
		}
	}
	return [text.slice(0, best), text.slice(best + 1)];
}

/**
 * The links worth drawing: both ends among the notes, not a note linking itself, and one per
 * pair of notes whichever way the links run.
 *
 * @returns Pairs of ids, each in the order first written.
 */
function uniqueEdges(ids: readonly string[], links: readonly LinkGraph.Link[]): [string, string][] {
	let known = new Set(ids);
	let seen = new Set<string>();
	let edges: [string, string][] = [];
	for (let { from, to } of links) {
		if (from === to || !known.has(from) || !known.has(to)) continue;
		let pair = from < to ? `${from}\u0000${to}` : `${to}\u0000${from}`;
		if (seen.has(pair)) continue;
		seen.add(pair);
		edges.push([from, to]);
	}
	return edges;
}

/**
 * Places every note without a given point: they start evenly round an ellipse in the order
 * written, then a force pass pushes every pair apart and pulls linked notes together, with
 * the given points held still. No randomness enters, so a graph always lays out the same way.
 * Without any given point the result is stretched to fill the drawing inside its margins.
 *
 * @returns Every note's place, by id.
 */
function layoutGraph(
	ids: readonly string[],
	edges: readonly [string, string][],
	fixed: ReadonlyMap<string, LinkGraph.Point>,
	width: number,
	height: number,
): Map<string, LinkGraph.Point> {
	let places = new Map<string, LinkGraph.Point>();
	let count = ids.length;
	let centre = { x: width / 2, y: (height + TOP_PAD - BOTTOM_PAD) / 2 };
	let radiusX = Math.max(1, width / 2 - SIDE_PAD);
	let radiusY = Math.max(1, (height - TOP_PAD - BOTTOM_PAD) / 2);
	ids.forEach((id, index) => {
		let angle = (2 * Math.PI * index) / Math.max(1, count) - Math.PI / 2;
		places.set(
			id,
			fixed.get(id) ?? {
				x: centre.x + radiusX * Math.cos(angle) * 0.8,
				y: centre.y + radiusY * Math.sin(angle) * 0.8,
			},
		);
	});
	let free = ids.filter((id) => !fixed.has(id));
	if (count < 2 || free.length === 0) return places;

	let ideal = Math.sqrt((radiusX * 2 * radiusY * 2) / count) * 0.9;
	for (let step = 0; step < LAYOUT_STEPS; step++) {
		let heat = (Math.min(width, height) / 8) * (1 - step / LAYOUT_STEPS);
		let moves = new Map<string, LinkGraph.Point>(ids.map((id) => [id, { x: 0, y: 0 }]));
		for (let a = 0; a < count; a++) {
			for (let b = a + 1; b < count; b++) {
				let pa = places.get(ids[a]!)!;
				let pb = places.get(ids[b]!)!;
				let dx = pa.x - pb.x;
				let dy = pa.y - pb.y;
				let distance = Math.max(0.01, Math.hypot(dx, dy));
				let push = (ideal * ideal) / distance;
				let ma = moves.get(ids[a]!)!;
				let mb = moves.get(ids[b]!)!;
				ma.x += (dx / distance) * push;
				ma.y += (dy / distance) * push;
				mb.x -= (dx / distance) * push;
				mb.y -= (dy / distance) * push;
			}
		}
		for (let [from, to] of edges) {
			let pa = places.get(from)!;
			let pb = places.get(to)!;
			let dx = pa.x - pb.x;
			let dy = pa.y - pb.y;
			let distance = Math.max(0.01, Math.hypot(dx, dy));
			let pull = (distance * distance) / ideal;
			let ma = moves.get(from)!;
			let mb = moves.get(to)!;
			ma.x -= (dx / distance) * pull;
			ma.y -= (dy / distance) * pull;
			mb.x += (dx / distance) * pull;
			mb.y += (dy / distance) * pull;
		}
		for (let id of free) {
			let move = moves.get(id)!;
			let length = Math.max(0.01, Math.hypot(move.x, move.y));
			let place = places.get(id)!;
			places.set(id, {
				x: clamp(place.x + (move.x / length) * Math.min(length, heat), SIDE_PAD, width - SIDE_PAD),
				y: clamp(
					place.y + (move.y / length) * Math.min(length, heat),
					TOP_PAD,
					height - BOTTOM_PAD,
				),
			});
		}
	}
	if (fixed.size === 0) stretch(places, width, height);
	separateLabels(places, free, width, height);
	return places;
}

/** Scales the laid-out places so they span the drawing inside its margins on both axes. */
function stretch(places: Map<string, LinkGraph.Point>, width: number, height: number): void {
	let points = [...places.values()];
	let minX = Math.min(...points.map((point) => point.x));
	let maxX = Math.max(...points.map((point) => point.x));
	let minY = Math.min(...points.map((point) => point.y));
	let maxY = Math.max(...points.map((point) => point.y));
	let spanX = maxX - minX;
	let spanY = maxY - minY;
	for (let [id, point] of places) {
		places.set(id, {
			x: spanX < 1 ? width / 2 : SIDE_PAD + ((point.x - minX) / spanX) * (width - 2 * SIDE_PAD),
			y:
				spanY < 1
					? (height + TOP_PAD - BOTTOM_PAD) / 2
					: TOP_PAD + ((point.y - minY) / spanY) * (height - TOP_PAD - BOTTOM_PAD),
		});
	}
}

/**
 * Nudges laid-out notes apart until no two labels share a box {@link LABEL_BOX} wide and tall,
 * moving each pair along the axis that needs less, so titles stay readable when the drawing is
 * scaled down to a phone. Only the notes the layout placed move.
 */
function separateLabels(
	places: Map<string, LinkGraph.Point>,
	free: readonly string[],
	width: number,
	height: number,
): void {
	let movable = new Set(free);
	let ids = [...places.keys()];
	for (let round = 0; round < 60; round++) {
		let moved = false;
		for (let a = 0; a < ids.length; a++) {
			for (let b = a + 1; b < ids.length; b++) {
				let pa = places.get(ids[a]!)!;
				let pb = places.get(ids[b]!)!;
				let overlapX = LABEL_BOX.width - Math.abs(pa.x - pb.x);
				let overlapY = LABEL_BOX.height - Math.abs(pa.y - pb.y);
				if (overlapX <= 0 || overlapY <= 0) continue;
				let share = (movable.has(ids[a]!) ? 1 : 0) + (movable.has(ids[b]!) ? 1 : 0);
				if (share === 0) continue;
				let alongX = overlapX * (width / LABEL_BOX.width) < overlapY * (height / LABEL_BOX.height);
				let step = (alongX ? overlapX : overlapY) / share / 2 + 1;
				let sign = alongX ? Math.sign(pa.x - pb.x || 1) : Math.sign(pa.y - pb.y || 1);
				for (let [id, point, direction] of [
					[ids[a]!, pa, sign],
					[ids[b]!, pb, -sign],
				] as const) {
					if (!movable.has(id)) continue;
					places.set(id, {
						x: alongX ? clamp(point.x + direction * step, SIDE_PAD, width - SIDE_PAD) : point.x,
						y: alongX ? point.y : clamp(point.y + direction * step, TOP_PAD, height - BOTTOM_PAD),
					});
				}
				moved = true;
			}
		}
		if (!moved) return;
	}
}

/** Holds a value between two bounds. */
function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

/** Rounds a coordinate to a tenth of a unit, which keeps the markup short and stable. */
function round(value: number): number {
	return Math.round(value * 10) / 10;
}

/**
 * A gentle curve between two nodes, bowed to one side by a fraction of its length, so links
 * that cross read apart.
 */
function edgePath(from: LinkGraph.Point, to: LinkGraph.Point): string {
	let dx = to.x - from.x;
	let dy = to.y - from.y;
	let length = Math.hypot(dx, dy) || 1;
	let bow = Math.min(32, length * 0.15);
	let cx = (from.x + to.x) / 2 - (dy / length) * bow;
	let cy = (from.y + to.y) / 2 + (dx / length) * bow;
	return `M${round(from.x)} ${round(from.y)} Q${round(cx)} ${round(cy)} ${round(to.x)} ${round(to.y)}`;
}

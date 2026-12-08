/**
 * One trip's route on a plain gridded sheet with no basemap, fitted to its own stops: a dotted
 * line in order and a numbered pin per stop, usually a link to that stop's entry. Pins and
 * labels that would cover a neighbour are moved apart, so stops a street apart stay legible.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw, vars } from "@sdxc/u/general";

import type { PinPlacement, PlotPoint } from "./utils/plotting.js";

import {
	createProjection,
	estimateLabelWidth,
	fitBounds,
	placePins,
	roundPlot,
} from "./utils/plotting.js";

/** The longest side of the stops' box, in SVG units, before the padding around it. */
const INNER_SIZE = 300;

/** The padding around the stops' box, room for pins and labels at the edges. */
const PADDING = 64;

/** A stop pin's radius. */
const PIN_RADIUS = 14;

/** A label's size and the height of its line. */
const LABEL_SIZE = 12;
const LINE_HEIGHT = 17;

/** Prop types for {@link RouteMap} and its parts. */
export namespace RouteMap {
	/**
	 * The custom properties the map reads, set on it through `mix` or `style`. Each one falls
	 * back to the default look.
	 */
	export interface CustomProperties {
		/** The sheet's paper. */
		"--ui-route-map-paper"?: string;
		/** The border, the pins' outline and the labels. */
		"--ui-route-map-ink"?: string;
		/** The grid's lines and the tethers to moved pins. */
		"--ui-route-map-rule"?: string;
		/** The route and the pins when they set no colour. */
		"--ui-route-map-accent"?: string;
		/** The number's colour on a pin. */
		"--ui-route-map-on-accent"?: string;
		/** The labels' typeface. */
		"--ui-route-map-font-family"?: string;
		/** The focus ring's colour on a linked stop. */
		"--ui-route-map-ring-color"?: string;
	}

	/** Every native `<svg>` attribute, plus the stops and how to draw each one. */
	export interface Props<T> extends Omit<TagProps<"svg">, "children"> {
		/** The stops in the order travelled; the route runs through them in this order. */
		items: readonly T[];
		/** Where a stop is, as `[longitude, latitude]`. */
		positionOf: (item: T) => PlotPoint;
		/** The stop's label text, measured to keep labels apart; write the same text in the stop. */
		labelOf?: (item: T) => string;
		/** The route's colour. */
		color?: string;
		/** Draws one stop as a {@link RouteMap.Stop}. */
		children: (item: T, index: number) => RemixNode;
	}

	/** What the map shares with each stop. */
	export interface StopContext {
		index: number;
		point: readonly [x: number, y: number];
		placement: PinPlacement;
	}

	/**
	 * Every native SVG `<a>` attribute, plus the pin's colour and its label. Without `href` the
	 * stop is a `<g>`.
	 */
	export interface StopProps extends Omit<TagProps<"g">, "children"> {
		/** The entry the stop links to, such as `#day-2`. */
		href?: string;
		/** The pin's fill; the route's colour by default. */
		color?: string;
		/** The label beside the pin; it also names a linked stop. */
		children?: RemixNode;
	}
}

/** Hands one stop its number and placement, around whatever the caller drew for it. */
function RouteMapItem(
	handle: Handle<{ value: RouteMap.StopContext; children: RemixNode }, RouteMap.StopContext>,
) {
	return () => {
		handle.context.set(handle.props.value);
		return <>{handle.props.children}</>;
	};
}

/**
 * Renders the map as an `<svg role="group">` fitted to the stops' bounding box, with a light
 * grid, the dotted route in travel order and one {@link RouteMap.Stop} per item. Name it with
 * `aria-label`; it scales to its container's width.
 *
 * @example
 * <RouteMap items={days} positionOf={(day) => [day.lng, day.lat]} labelOf={(day) => day.place} aria-label="Route">
 * 	{(day, index) => <RouteMap.Stop href={`#day-${index + 1}`}>{day.place}</RouteMap.Stop>}
 * </RouteMap>
 */
export function RouteMap<T>(handle: Handle<RouteMap.Props<T>>) {
	return () => {
		let { children, color, items, labelOf, mix, positionOf, ...rest } = handle.props;
		let positions = items.map(positionOf);
		let bounds = fitBounds(positions.length === 0 ? [[0, 0]] : positions);
		let ratio = createProjection(bounds, 1000).height / 1000;
		let innerWidth = ratio <= 1 ? INNER_SIZE : roundPlot(INNER_SIZE / ratio);
		let projection = createProjection(bounds, innerWidth);
		let width = roundPlot(innerWidth + PADDING * 2);
		let height = roundPlot(projection.height + PADDING * 2);
		let points = positions.map((position) => {
			let [x, y] = projection.project(position);
			return [roundPlot(x + PADDING), roundPlot(y + PADDING)] as const;
		});
		let placements = placePins(
			points.map(([x, y], index) => ({
				x,
				y,
				labelWidth: estimateLabelWidth(labelOf?.(items[index]!) ?? "", LABEL_SIZE),
			})),
			{ radius: PIN_RADIUS, lineHeight: LINE_HEIGHT, width, height },
		);
		return (
			<svg
				role="group"
				data-slot="route-map"
				{...rest}
				viewBox={`0 0 ${width} ${height}`}
				mix={mergeMix<SVGSVGElement>(
					[mapStyles(), ...(color === undefined ? [] : [vars({ "ui-route-map-accent": color })])],
					mix,
				)}
			>
				<rect
					width={width}
					height={height}
					fill="var(--ui-route-map-paper, var(--ui-bg, Canvas))"
					stroke="var(--ui-route-map-ink, var(--ui-neutral-fg-emphasis))"
					stroke-width="1.5"
				/>
				<path
					aria-hidden="true"
					d={Array.from(
						{ length: 7 },
						(_, line) =>
							`M${roundPlot((width / 8) * (line + 1))} 0 V${height} M0 ${roundPlot((height / 8) * (line + 1))} H${width}`,
					).join(" ")}
					stroke="var(--ui-route-map-rule, var(--ui-neutral-border))"
					stroke-width="0.6"
				/>
				<path
					aria-hidden="true"
					data-slot="route-map-route"
					d={points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join(" ")}
					fill="none"
					stroke="var(--ui-route-map-accent, var(--ui-brand-bg-solid))"
					stroke-width="3"
					stroke-dasharray="2 7"
					stroke-linecap="round"
				/>
				{items.map((item, index) => (
					<RouteMapItem value={{ index, point: points[index]!, placement: placements[index]! }}>
						{children(item, index)}
					</RouteMapItem>
				))}
			</svg>
		);
	};
}

/**
 * One stop: a pin numbered in travel order with its label beside it. A pin moved off a
 * neighbour keeps a tether to its true point, and a label moved off its pin's line keeps a
 * leader to it; with `href` the stop is a link named by its number and label.
 */
RouteMap.Stop = function RouteMapStop(handle: Handle<RouteMap.StopProps>) {
	return () => {
		let { children, color, href, ...rest } = handle.props;
		let context = handle.context.get(RouteMapItem) as RouteMap.StopContext | undefined;
		if (context === undefined) return null;
		let { index, placement, point } = context;
		let ink = "var(--ui-route-map-ink, var(--ui-neutral-fg-emphasis))";
		let paper = "var(--ui-route-map-paper, var(--ui-bg, Canvas))";
		let fill = color ?? "var(--ui-route-map-accent, var(--ui-brand-bg-solid))";
		let edge = placement.anchor === "start" ? placement.x + PIN_RADIUS : placement.x - PIN_RADIUS;
		let body = (
			<>
				{placement.moved ? (
					<g aria-hidden="true" data-slot="route-map-tether">
						<path
							d={`M${point[0]} ${point[1]} L${placement.x} ${placement.y}`}
							stroke={ink}
							stroke-width="1"
						/>
						<circle cx={point[0]} cy={point[1]} r="3" fill={ink} />
					</g>
				) : null}
				{placement.shifted ? (
					<path
						aria-hidden="true"
						data-slot="route-map-leader"
						d={`M${edge} ${placement.y} L${placement.labelX} ${placement.labelY}`}
						stroke="var(--ui-route-map-rule, var(--ui-neutral-border-strong))"
						stroke-width="1"
					/>
				) : null}
				<circle
					cx={placement.x}
					cy={placement.y}
					r={PIN_RADIUS}
					fill={fill}
					stroke={ink}
					stroke-width="2"
				/>
				<text
					x={placement.x}
					y={roundPlot(placement.y + 5)}
					font-size="14"
					font-weight="700"
					text-anchor="middle"
					fill="var(--ui-route-map-on-accent, var(--ui-brand-fg-on-solid, white))"
				>
					{index + 1}
				</text>
				{children === undefined ? null : (
					<text
						data-slot="route-map-label"
						x={placement.labelX}
						y={roundPlot(placement.labelY + 4)}
						font-size={LABEL_SIZE}
						text-anchor={placement.anchor}
						fill={ink}
						paint-order="stroke"
						stroke={paper}
						stroke-width="4"
					>
						{children}
					</text>
				)}
			</>
		);
		if (href === undefined) {
			return (
				<g data-slot="route-map-stop" {...rest}>
					{body}
				</g>
			);
		}
		return (
			<a data-slot="route-map-stop" href={href} {...(rest as object)}>
				{body}
			</a>
		);
	};
};

/** The map's look: full width, the labels' face, and a linked stop's focus ring. */
function mapStyles() {
	return raw<SVGSVGElement>({
		display: "block",
		inlineSize: "100%",
		blockSize: "auto",
		overflow: "visible",
		fontFamily: "var(--ui-route-map-font-family, var(--ui-font-mono, monospace))",
		"& a:focus": { outline: "none" },
		"& a:focus-visible > circle": {
			stroke: "var(--ui-route-map-ring-color, var(--ui-brand-ring))",
			strokeWidth: "5",
		},
		"& a:hover > [data-slot=route-map-label]": { textDecoration: "underline" },
	});
}

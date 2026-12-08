/**
 * A navigator's plotting sheet drawn as SVG with no basemap and no tiles: a graticule of real
 * latitude and longitude, courses plotted as dashed arcs, pins that link to what happened
 * there, and a compass rose. It charts places a person went without loading a map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

import type { PlotBounds, PlotPoint, Projection } from "./utils/plotting.js";

import { createProjection, roundPlot } from "./utils/plotting.js";

/** The sheet's width in SVG units; its height follows the bounds. */
const SHEET_WIDTH = 1000;

/** The room around the sheet for the graticule's labels and the pins near an edge. */
const MARGIN = { top: 16, end: 24, bottom: 34, start: 44 } as const;

/** Prop types for {@link PlottingChart} and its parts. */
export namespace PlottingChart {
	/**
	 * The custom properties the sheet reads, set on it through `mix` or `style`. Each one falls
	 * back to the default look.
	 */
	export interface CustomProperties {
		/** The sheet's paper. */
		"--ui-plotting-chart-paper"?: string;
		/** The sheet's border, the pins' outline, the rose and the labels. */
		"--ui-plotting-chart-ink"?: string;
		/** The graticule's lines. */
		"--ui-plotting-chart-rule"?: string;
		/** The graticule's labels. */
		"--ui-plotting-chart-muted"?: string;
		/** A pin's and a course's colour when they set none. */
		"--ui-plotting-chart-accent"?: string;
		/** The typeface of every label. */
		"--ui-plotting-chart-font-family"?: string;
		/** The focus ring's colour on a linked pin. */
		"--ui-plotting-chart-ring-color"?: string;
	}

	/** Every native `<svg>` attribute, plus the part of the globe the sheet covers. */
	export interface Props extends TagProps<"svg"> {
		/** West, east, south and north edges in degrees. */
		bounds: PlotBounds;
		/** Graticule, courses, pins and rose, drawn in the order written. */
		children?: RemixNode;
	}

	/** What the sheet shares with its parts. */
	export interface Context {
		projection: Projection;
		bounds: PlotBounds;
	}

	/** Every native `<g>` attribute, plus the spacing of the lines and whether they are labelled. */
	export interface GraticuleProps extends TagProps<"g"> {
		/** Degrees between lines. @default 10 */
		step?: number;
		/** Writes each line's degrees along the sheet's bottom and start edges. @default true */
		labels?: boolean;
	}

	/** Every native `<path>` attribute, plus where the course runs and its colour. */
	export interface CourseProps extends Omit<TagProps<"path">, "from" | "to"> {
		from: PlotPoint;
		to: PlotPoint;
		/** The course's colour. */
		color?: string;
		/** How far the arc bows north, as a share of its length. @default 0.28 */
		bend?: number;
	}

	/**
	 * Every native SVG `<a>` attribute, plus where the pin stands and how it looks. Without
	 * `href` the pin is a `<g>`.
	 */
	export interface PinProps extends Omit<TagProps<"g">, "children"> {
		at: PlotPoint;
		/** The page the pin links to. */
		href?: string;
		/** The pin's fill. */
		color?: string;
		/** A filled `dot`, or a `ring` around a small dot for home or a start. @default "dot" */
		shape?: "dot" | "ring";
		/** The label written under the pin; it also names a linked pin. */
		children?: RemixNode;
	}

	/** Every native `<g>` attribute, plus which corner of the sheet holds the rose. */
	export interface CompassRoseProps extends TagProps<"g"> {
		/** @default "bottom-end" */
		corner?: "top-start" | "top-end" | "bottom-start" | "bottom-end";
	}
}

/** The projection a part falls back to outside a sheet, covering the whole globe. */
function fallbackContext(): PlottingChart.Context {
	let bounds = { west: -180, east: 180, south: -60, north: 75 };
	return { bounds, projection: createProjection(bounds, SHEET_WIDTH) };
}

/** The sheet's projection as a part reads it, or the whole globe's outside a sheet. */
function sheet(context: unknown): PlottingChart.Context {
	return (context as PlottingChart.Context | undefined) ?? fallbackContext();
}

/**
 * Renders the sheet as an `<svg role="group">` 1000 units wide, its height following `bounds`
 * at the latitude it is centred on, and projects every part's coordinates onto it. Name the
 * sheet with `aria-label`; it scales to its container's width.
 *
 * @example
 * <PlottingChart bounds={{ west: -20, east: 150, south: 30, north: 68 }} aria-label="Every journey">
 * 	<PlottingChart.Graticule />
 * 	<PlottingChart.Course from={[4.48, 51.92]} to={[139.69, 35.68]} />
 * 	<PlottingChart.Pin at={[139.69, 35.68]} href="/journeys/tokyo">Tokyo</PlottingChart.Pin>
 * 	<PlottingChart.CompassRose />
 * </PlottingChart>
 */
export function PlottingChart(handle: Handle<PlottingChart.Props, PlottingChart.Context>) {
	return () => {
		let { bounds, children, mix, ...rest } = handle.props;
		let projection = createProjection(bounds, SHEET_WIDTH);
		handle.context.set({ projection, bounds });
		let width = SHEET_WIDTH + MARGIN.start + MARGIN.end;
		let height = projection.height + MARGIN.top + MARGIN.bottom;
		return (
			<svg
				role="group"
				data-slot="plotting-chart"
				{...rest}
				viewBox={`${-MARGIN.start} ${-MARGIN.top} ${width} ${height}`}
				mix={mergeMix<SVGSVGElement>([chartStyles()], mix)}
			>
				<rect
					data-slot="plotting-chart-sheet"
					width={SHEET_WIDTH}
					height={projection.height}
					fill="var(--ui-plotting-chart-paper, var(--ui-bg, Canvas))"
					stroke="var(--ui-plotting-chart-ink, var(--ui-neutral-fg-emphasis))"
					stroke-width="1.5"
				/>
				{children}
			</svg>
		);
	};
}

/**
 * The grid of meridians and parallels every `step` degrees, every third line heavier, with
 * their degrees written outside the sheet's bottom and start edges.
 */
PlottingChart.Graticule = function PlottingChartGraticule(
	handle: Handle<PlottingChart.GraticuleProps>,
) {
	return () => {
		let { labels = true, step = 10, ...rest } = handle.props;
		let { bounds, projection } = sheet(handle.context.get(PlottingChart));
		let meridians: number[] = [];
		for (let lng = Math.ceil(bounds.west / step) * step; lng <= bounds.east; lng += step) {
			meridians.push(lng);
		}
		let parallels: number[] = [];
		for (let lat = Math.ceil(bounds.south / step) * step; lat <= bounds.north; lat += step) {
			parallels.push(lat);
		}
		return (
			<g data-slot="plotting-chart-graticule" aria-hidden="true" {...rest}>
				{meridians.map((lng) => {
					let [x] = projection.project([lng, bounds.north]);
					return (
						<g>
							<path
								d={`M${x} 0 V${projection.height}`}
								stroke="var(--ui-plotting-chart-rule, var(--ui-neutral-border))"
								stroke-width={lng % (step * 3) === 0 ? "1.2" : "0.6"}
							/>
							{labels ? (
								<text
									x={x}
									y={projection.height + 20}
									font-size="12"
									text-anchor="middle"
									fill="var(--ui-plotting-chart-muted, var(--ui-neutral-fg-muted))"
								>
									{degrees(lng, "E", "W")}
								</text>
							) : null}
						</g>
					);
				})}
				{parallels.map((lat) => {
					let [, y] = projection.project([bounds.west, lat]);
					return (
						<g>
							<path
								d={`M0 ${y} H${projection.width}`}
								stroke="var(--ui-plotting-chart-rule, var(--ui-neutral-border))"
								stroke-width="0.8"
							/>
							{labels ? (
								<text
									x="-8"
									y={roundPlot(y + 4)}
									font-size="12"
									text-anchor="end"
									fill="var(--ui-plotting-chart-muted, var(--ui-neutral-fg-muted))"
								>
									{degrees(lat, "N", "S")}
								</text>
							) : null}
						</g>
					);
				})}
			</g>
		);
	};
};

/** Writes a line's degrees with its hemisphere, `20°W` or `40°N`; zero carries none. */
function degrees(value: number, positive: string, negative: string): string {
	if (value === 0) return "0°";
	return `${Math.abs(value)}°${value > 0 ? positive : negative}`;
}

/** A course from one point to another as a dashed arc bowing north, drawn under the pins. */
PlottingChart.Course = function PlottingChartCourse(handle: Handle<PlottingChart.CourseProps>) {
	return () => {
		let { bend = 0.28, color, from, to, ...rest } = handle.props;
		let { projection } = sheet(handle.context.get(PlottingChart));
		let [x1, y1] = projection.project(from);
		let [x2, y2] = projection.project(to);
		let lift = Math.hypot(x2 - x1, y2 - y1) * bend;
		let control = [roundPlot((x1 + x2) / 2), roundPlot(Math.min(y1, y2) - lift)];
		return (
			<path
				data-slot="plotting-chart-course"
				aria-hidden="true"
				fill="none"
				stroke={color ?? "var(--ui-plotting-chart-accent, var(--ui-brand-bg-solid))"}
				stroke-width="2.2"
				stroke-dasharray="7 6"
				{...rest}
				d={`M${x1} ${y1} Q${control[0]} ${control[1]} ${x2} ${y2}`}
			/>
		);
	};
};

/**
 * A pin at a point with its label written under it. With `href` it is a link whose name is the
 * label; without, a plain mark such as home.
 */
PlottingChart.Pin = function PlottingChartPin(handle: Handle<PlottingChart.PinProps>) {
	return () => {
		let { at, children, color, href, shape = "dot", ...rest } = handle.props;
		let { projection } = sheet(handle.context.get(PlottingChart));
		let [x, y] = projection.project(at);
		let fill = color ?? "var(--ui-plotting-chart-accent, var(--ui-brand-bg-solid))";
		let ink = "var(--ui-plotting-chart-ink, var(--ui-neutral-fg-emphasis))";
		let mark =
			shape === "ring" ? (
				<>
					<circle cx={x} cy={y} r="7" fill={ink} />
					<circle cx={x} cy={y} r="12" fill="none" stroke={ink} stroke-width="1.2" />
				</>
			) : (
				<>
					<circle cx={x} cy={y} r="14" fill={fill} stroke={ink} stroke-width="2" />
					<circle cx={x} cy={y} r="4" fill="var(--ui-plotting-chart-paper, var(--ui-bg, Canvas))" />
				</>
			);
		let label =
			children === undefined ? null : (
				<text
					x={x}
					y={roundPlot(y + 34)}
					font-size="14"
					font-weight="700"
					text-anchor="middle"
					fill={ink}
					paint-order="stroke"
					stroke="var(--ui-plotting-chart-paper, var(--ui-bg, Canvas))"
					stroke-width="4"
				>
					{children}
				</text>
			);
		if (href === undefined) {
			return (
				<g data-slot="plotting-chart-pin" data-shape={shape} {...rest}>
					{mark}
					{label}
				</g>
			);
		}
		return (
			<a data-slot="plotting-chart-pin" data-shape={shape} href={href} {...(rest as object)}>
				{mark}
				{label}
			</a>
		);
	};
};

/** The rose's distance from the sheet's edges, its outer radius and a margin. */
const ROSE_INSET = 64;

/** A plain compass rose, north up, in one corner of the sheet. */
PlottingChart.CompassRose = function PlottingChartCompassRose(
	handle: Handle<PlottingChart.CompassRoseProps>,
) {
	return () => {
		let { corner = "bottom-end", ...rest } = handle.props;
		let { projection } = sheet(handle.context.get(PlottingChart));
		let x = corner.endsWith("end") ? projection.width - ROSE_INSET : ROSE_INSET;
		let y = corner.startsWith("bottom") ? projection.height - ROSE_INSET + 8 : ROSE_INSET;
		let ink = "var(--ui-plotting-chart-ink, var(--ui-neutral-fg-emphasis))";
		return (
			<g
				data-slot="plotting-chart-compass-rose"
				aria-hidden="true"
				{...rest}
				transform={`translate(${roundPlot(x)} ${roundPlot(y)})`}
			>
				<circle r="40" fill="none" stroke={ink} stroke-width="1" />
				<circle
					r="30"
					fill="none"
					stroke="var(--ui-plotting-chart-rule, var(--ui-neutral-border))"
					stroke-width="1"
				/>
				<path d="M0 -38 L7 0 L0 38 L-7 0Z" fill={ink} />
				<path
					d="M-38 0 L0 -6 L38 0 L0 6Z"
					fill="var(--ui-plotting-chart-muted, var(--ui-neutral-fg-muted))"
				/>
				<path
					d="M0 -38 L7 0 L-7 0Z"
					fill="var(--ui-plotting-chart-accent, var(--ui-brand-bg-solid))"
				/>
				<text y="-46" font-size="12" font-weight="700" text-anchor="middle" fill={ink}>
					N
				</text>
			</g>
		);
	};
};

/** The sheet's look: full width, the labels' face, and a linked pin's focus ring. */
function chartStyles() {
	return raw<SVGSVGElement>({
		display: "block",
		inlineSize: "100%",
		blockSize: "auto",
		overflow: "visible",
		fontFamily: "var(--ui-plotting-chart-font-family, var(--ui-font-mono, monospace))",
		"& a": { cursor: "pointer" },
		"& a:focus": { outline: "none" },
		"& a:focus-visible > circle:first-child": {
			stroke: "var(--ui-plotting-chart-ring-color, var(--ui-brand-ring))",
			strokeWidth: "5",
		},
		"& a:hover > text": { textDecoration: "underline" },
	});
}

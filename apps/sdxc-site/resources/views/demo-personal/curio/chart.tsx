/**
 * The journeys drawer's charts, drawn as a navigator's plotting sheet: a graticule of real
 * latitude and longitude with every trip pinned and its course plotted from home, and per trip
 * a route of numbered day stops, each a link to that day's entry on the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Journey } from "./data/journeys";

import { HOME } from "./data/journeys";

/** The sheet's width in SVG units; its height follows the latitude span. */
const SHEET_WIDTH = 1000;

/** The part of the globe the sheet covers, wide enough for every trip and home. */
const BOUNDS = { west: -20, east: 150, south: 30, north: 68 } as const;

/** How much taller a degree of latitude is drawn than a degree of longitude, near 50°N. */
const LAT_STRETCH = 1.55;

/** Projects a longitude and latitude onto the sheet, equirectangular with stretched latitude. */
function project(lng: number, lat: number): [number, number] {
	let scale = SHEET_WIDTH / (BOUNDS.east - BOUNDS.west);
	return [(lng - BOUNDS.west) * scale, (BOUNDS.north - lat) * scale * LAT_STRETCH];
}

/** Rounds a coordinate to one decimal, which keeps the markup short. */
function r(value: number): number {
	return Math.round(value * 10) / 10;
}

namespace PlottingChart {
	export interface Props {
		journeys: readonly Journey[];
		/** Builds the address of one journey's page from its slug. */
		hrefFor: (slug: string) => string;
		/** Draws only the sheet's middle, without labels, for a small piece on the front wall. */
		compact?: boolean;
	}
}

/**
 * Every journey pinned where it began, with its course plotted from Rotterdam as a dashed arc.
 * Each pin is a link named after its trip; the sheet carries no coastlines, only the grid.
 */
export function PlottingChart(handle: Handle<PlottingChart.Props>) {
	return () => {
		let { compact, hrefFor, journeys } = handle.props;
		let height = r(project(0, BOUNDS.south)[1]);
		let [homeX, homeY] = project(HOME.lng, HOME.lat);
		let meridians = Array.from(
			{ length: (BOUNDS.east - BOUNDS.west) / 10 + 1 },
			(_, index) => BOUNDS.west + index * 10,
		);
		let parallels = Array.from(
			{ length: Math.floor((BOUNDS.north - BOUNDS.south) / 10) + 1 },
			(_, index) => BOUNDS.south + index * 10,
		);
		return (
			<svg
				viewBox={
					compact
						? `-24 -24 ${SHEET_WIDTH + 48} ${height + 60}`
						: `-30 -10 ${SHEET_WIDTH + 60} ${height + 40}`
				}
				role="group"
				aria-label="Plotting sheet of every journey, pinned by latitude and longitude, with the course from Rotterdam"
				width="100%"
				style="display:block;font-family:var(--curio-mono)"
			>
				<rect
					width={SHEET_WIDTH}
					height={height}
					fill="var(--curio-paper)"
					stroke="var(--curio-ink)"
					stroke-width="1.5"
				/>
				{meridians.map((lng) => {
					let [x] = project(lng, 0);
					return (
						<g>
							<path
								d={`M${r(x)} 0 V${height}`}
								stroke="var(--curio-rule)"
								stroke-width={lng % 30 === 0 ? "1.2" : "0.6"}
							/>
							{compact ? null : (
								<text
									x={r(x)}
									y={height + 18}
									font-size="11"
									text-anchor="middle"
									fill="var(--curio-muted)"
								>
									{lng < 0 ? `${-lng}°W` : `${lng}°E`}
								</text>
							)}
						</g>
					);
				})}
				{parallels.map((lat) => {
					let [, y] = project(0, lat);
					return (
						<g>
							<path
								d={`M0 ${r(y)} H${SHEET_WIDTH}`}
								stroke="var(--curio-rule)"
								stroke-width="0.8"
							/>
							{compact ? null : (
								<text
									x="-8"
									y={r(y + 4)}
									font-size="11"
									text-anchor="end"
									fill="var(--curio-muted)"
								>
									{`${lat}°N`}
								</text>
							)}
						</g>
					);
				})}
				{journeys.map((journey) => {
					let first = journey.days[0]!;
					let [x, y] = project(first.lng, first.lat);
					let lift = Math.abs(x - homeX) * 0.28 + 30;
					return (
						<path
							d={`M${r(homeX)} ${r(homeY)} Q${r((homeX + x) / 2)} ${r(Math.min(homeY, y) - lift)} ${r(x)} ${r(y)}`}
							fill="none"
							stroke={journey.color}
							stroke-width="2.2"
							stroke-dasharray="7 6"
						/>
					);
				})}
				<g>
					<circle cx={r(homeX)} cy={r(homeY)} r="7" fill="var(--curio-ink)" />
					<circle
						cx={r(homeX)}
						cy={r(homeY)}
						r="12"
						fill="none"
						stroke="var(--curio-ink)"
						stroke-width="1.2"
					/>
					<text
						x={r(homeX + 16)}
						y={r(homeY + 22)}
						font-size="13"
						fill="var(--curio-ink)"
						font-weight="700"
					>
						HOME · ROTTERDAM
					</text>
				</g>
				{journeys.map((journey) => {
					let first = journey.days[0]!;
					let [x, y] = project(first.lng, first.lat);
					return (
						<a href={hrefFor(journey.slug)} aria-label={`${journey.title}, ${journey.country}`}>
							<circle
								cx={r(x)}
								cy={r(y)}
								r="16"
								fill={journey.color}
								stroke="var(--curio-ink)"
								stroke-width="2"
							/>
							<circle cx={r(x)} cy={r(y)} r="4" fill="var(--curio-paper)" />
							<text
								x={r(x)}
								y={r(y + 36)}
								font-size="14"
								text-anchor="middle"
								fill="var(--curio-ink)"
								font-weight="700"
							>
								{journey.title.toUpperCase()}
							</text>
						</a>
					);
				})}
				{compact ? null : <CompassRose x={SHEET_WIDTH - 70} y={height - 70} />}
			</svg>
		);
	};
}

namespace CompassRose {
	export interface Props {
		x: number;
		y: number;
	}
}

/** A plain compass rose in the sheet's corner, north up. */
function CompassRose(handle: Handle<CompassRose.Props>) {
	return () => {
		let { x, y } = handle.props;
		return (
			<g transform={`translate(${x} ${y})`} aria-hidden="true">
				<circle r="40" fill="none" stroke="var(--curio-ink)" stroke-width="1" />
				<circle r="30" fill="none" stroke="var(--curio-rule)" stroke-width="1" />
				<path d="M0 -38 L7 0 L0 38 L-7 0Z" fill="var(--curio-ink)" />
				<path d="M-38 0 L0 -6 L38 0 L0 6Z" fill="var(--curio-muted)" />
				<path d="M0 -38 L7 0 L-7 0Z" fill="var(--curio-records)" />
				<text y="-46" font-size="12" text-anchor="middle" fill="var(--curio-ink)" font-weight="700">
					N
				</text>
			</g>
		);
	};
}

namespace RouteMap {
	export interface Props {
		journey: Journey;
	}
}

/**
 * One trip's route, fitted to its own stops: a dotted line in the order of the days, each stop
 * a numbered pin that links to that day's entry further down the page.
 */
export function RouteMap(handle: Handle<RouteMap.Props>) {
	return () => {
		let { journey } = handle.props;
		let lats = journey.days.map((day) => day.lat);
		let lngs = journey.days.map((day) => day.lng);
		let [west, east, south, north] = [
			Math.min(...lngs),
			Math.max(...lngs),
			Math.min(...lats),
			Math.max(...lats),
		];
		let spanX = Math.max(east - west, 0.05);
		let spanY = Math.max(north - south, 0.05) * LAT_STRETCH;
		let size = 400;
		let pad = 60;
		let scale = (size - pad * 2) / Math.max(spanX, spanY);
		let width = r(spanX * scale + pad * 2);
		let height = r(spanY * scale + pad * 2);
		let place = (lng: number, lat: number): [number, number] => [
			r(pad + (lng - west) * scale),
			r(pad + (north - lat) * scale * LAT_STRETCH),
		];
		let points = journey.days.map((day) => place(day.lng, day.lat));
		return (
			<svg
				viewBox={`0 0 ${width} ${height}`}
				role="group"
				aria-label={`Route of ${journey.title}, ${journey.days.length} days`}
				width="100%"
				style="display:block;font-family:var(--curio-mono);overflow:visible"
			>
				<rect
					width={width}
					height={height}
					fill="var(--curio-paper)"
					stroke="var(--curio-ink)"
					stroke-width="1.5"
				/>
				{Array.from({ length: 9 }, (_, index) => (
					<path
						d={`M${r((width / 8) * index)} 0 V${height} M0 ${r((height / 8) * index)} H${width}`}
						stroke="var(--curio-rule)"
						stroke-width="0.6"
					/>
				))}
				<path
					d={points.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join(" ")}
					fill="none"
					stroke={journey.color}
					stroke-width="3"
					stroke-dasharray="2 7"
					stroke-linecap="round"
				/>
				{journey.days.map((day, index) => {
					let [x, y] = points[index]!;
					let onRight = x > width / 2;
					let labelY = index % 2 === 0 ? r(y + 4) : r(y + 14);
					return (
						<a href={`#day-${index + 1}`} aria-label={`Day ${index + 1}, ${day.place}`}>
							<circle
								cx={x}
								cy={y}
								r="15"
								fill={journey.color}
								stroke="var(--curio-ink)"
								stroke-width="2"
							/>
							<text
								x={x}
								y={r(y + 5)}
								font-size="14"
								text-anchor="middle"
								fill="var(--curio-on-key)"
								font-weight="700"
							>
								{index + 1}
							</text>
							<text
								x={onRight ? r(x - 20) : r(x + 20)}
								y={labelY}
								font-size="12"
								text-anchor={onRight ? "end" : "start"}
								fill="var(--curio-ink)"
								paint-order="stroke"
								stroke="var(--curio-paper)"
								stroke-width="4"
							>
								{day.place.toUpperCase()}
							</text>
						</a>
					);
				})}
			</svg>
		);
	};
}

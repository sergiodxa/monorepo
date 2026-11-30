/**
 * The journeys drawer's charts, drawn as a navigator's plotting sheet: every trip pinned on a
 * graticule of real latitude and longitude with its course plotted from home, and per trip a
 * route of numbered day stops, each a link to that day's entry on the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { PlottingChart, RouteMap } from "@sdxc/ui/map";

import type { Journey } from "./data/journeys";

import { HOME } from "./data/journeys";
import { MONO } from "./parts";

/** The part of the globe the sheet covers, wide enough for every trip and home. */
const BOUNDS = { west: -20, east: 150, south: 30, north: 68 } as const;

/** Home as the sheet reads a position, longitude first. */
const HOME_AT = [HOME.lng, HOME.lat] as const;

/** The cabinet's paper, ink and stamp red on both charts. */
const CHART_STYLES = {
	"--ui-plotting-chart-paper": "var(--curio-paper)",
	"--ui-plotting-chart-ink": "var(--curio-ink)",
	"--ui-plotting-chart-rule": "var(--curio-rule)",
	"--ui-plotting-chart-muted": "var(--curio-muted)",
	"--ui-plotting-chart-accent": "var(--curio-records)",
	"--ui-plotting-chart-font-family": MONO,
	"--ui-plotting-chart-ring-color": "var(--curio-ink)",
	"--ui-route-map-paper": "var(--curio-paper)",
	"--ui-route-map-ink": "var(--curio-ink)",
	"--ui-route-map-rule": "var(--curio-rule)",
	"--ui-route-map-on-accent": "var(--curio-on-key)",
	"--ui-route-map-font-family": MONO,
	"--ui-route-map-ring-color": "var(--curio-ink)",
} as const;

namespace JourneysChart {
	export interface Props {
		journeys: readonly Journey[];
		/** Builds the address of one journey's page from its slug. */
		hrefFor: (slug: string) => string;
		/**
		 * Draws the sheet without degree labels, rose or pin links, for a piece on the front
		 * wall that is already one link as a whole.
		 */
		compact?: boolean;
	}
}

/**
 * Every journey pinned where it began, with its course plotted from Rotterdam as a dashed arc.
 * Each pin is a link named after its trip; the sheet carries no coastlines, only the grid.
 */
export function JourneysChart(handle: Handle<JourneysChart.Props>) {
	return () => {
		let { compact = false, hrefFor, journeys } = handle.props;
		return (
			<PlottingChart
				bounds={BOUNDS}
				aria-label="Plotting sheet of every journey, pinned by latitude and longitude, with the course from Rotterdam"
				mix={[raw(CHART_STYLES)]}
			>
				<PlottingChart.Graticule labels={!compact} />
				{journeys.map((journey) => (
					<PlottingChart.Course from={HOME_AT} to={startOf(journey)} color={journey.color} />
				))}
				<PlottingChart.Pin at={HOME_AT} shape="ring">
					HOME · ROTTERDAM
				</PlottingChart.Pin>
				{journeys.map((journey) => (
					<PlottingChart.Pin
						at={startOf(journey)}
						color={journey.color}
						href={compact ? undefined : hrefFor(journey.slug)}
						aria-label={compact ? undefined : `${journey.title}, ${journey.country}`}
					>
						{journey.title.toUpperCase()}
					</PlottingChart.Pin>
				))}
				{compact ? null : <PlottingChart.CompassRose corner="top-end" />}
			</PlottingChart>
		);
	};
}

/** Where a journey began, as the sheet reads a position: its first day's longitude, latitude. */
function startOf(journey: Journey): readonly [number, number] {
	let first = journey.days[0]!;
	return [first.lng, first.lat];
}

namespace JourneyRoute {
	export interface Props {
		journey: Journey;
	}
}

/**
 * One trip's route, fitted to its own stops: a dotted line in the order of the days, each stop
 * a numbered pin that links to that day's entry further down the page.
 */
export function JourneyRoute(handle: Handle<JourneyRoute.Props>) {
	return () => {
		let { journey } = handle.props;
		return (
			<RouteMap
				items={journey.days}
				positionOf={(day) => [day.lng, day.lat]}
				labelOf={(day) => day.place.toUpperCase()}
				color={journey.color}
				aria-label={`Route of ${journey.title}, ${journey.days.length} days`}
				mix={[raw(CHART_STYLES)]}
			>
				{(day, index) => (
					<RouteMap.Stop href={`#day-${index + 1}`} aria-label={`Day ${index + 1}, ${day.place}`}>
						{day.place.toUpperCase()}
					</RouteMap.Stop>
				)}
			</RouteMap>
		);
	};
}

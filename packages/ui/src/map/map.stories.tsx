/**
 * Stays pinned on an invented island, two of them close enough to share a bubble; one stay's
 * popup open; and a delivery on its way with the area to search.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { ISLAND, ISLAND_CENTER, LABELS } from "../test/map.js";

import type { GeoMap as GeoMapTypes } from "./map.js";

import { GeoMap } from "./map.js";

/** The island drawn in its own sea, with nothing to fetch. */
const BASEMAP: GeoMapTypes.Basemap = { kind: "geojson", data: ISLAND, ground: "water" };

/** One stay pinned on the island. */
interface Stay {
	id: string;
	at: [number, number];
	price: string;
}

/** The stays; the first two sit close enough to share a bubble. */
const STAYS: Stay[] = [
	{ id: "harbour", at: [-32.075, 43.985], price: "$182" },
	{ id: "quay", at: [-32.068, 43.988], price: "$164" },
	{ id: "lake", at: [-31.985, 44.012], price: "$240" },
	{ id: "west", at: [-32.09, 44.03], price: "$95" },
	{ id: "cliff", at: [-31.94, 44.03], price: "$310" },
];

/** The road a delivery takes across the island. */
const DELIVERY: [number, number][] = [
	[-31.89, 44.03],
	[-31.95, 43.96],
	[-32.08, 43.969],
];

/** The stage's buttons, the same on every map. */
function Controls() {
	return () => (
		<GeoMap.Controls>
			<GeoMap.ZoomIn aria-label="Zoom in" />
			<GeoMap.ZoomOut aria-label="Zoom out" />
			<GeoMap.Reset aria-label="Back to the island" />
			<GeoMap.Fullscreen aria-label="Full screen" />
		</GeoMap.Controls>
	);
}

/** The island with its stays; `open` presses the one by the lake, which has a popup. */
function StaysMap(handle: Handle<{ id: string; open?: boolean }>) {
	return () => (
		<div mix={css({ maxInlineSize: "44rem", blockSize: "26rem" })}>
			<GeoMap
				id={handle.props.id}
				label="Stays on Ilha Nova"
				center={ISLAND_CENTER}
				zoom={10}
				basemap={BASEMAP}
				labels={LABELS}
			>
				{STAYS.map((stay) =>
					stay.id === "lake" ? (
						<GeoMap.Marker
							key={stay.id}
							at={stay.at}
							mapKey={stay.id}
							current
							data-story-press={handle.props.open ? "" : undefined}
						>
							{stay.price}
							<GeoMap.Popup>
								<div mix={css({ padding: "0.875rem 1rem", display: "grid", gap: "0.25rem" })}>
									<strong>Casa do Lago</strong>
									<span mix={css({ color: "var(--ui-neutral-fg-muted)", fontSize: "0.875rem" })}>
										Two bedrooms by the water · sleeps four
									</span>
									<span mix={css({ fontWeight: 600 })}>$240 a night</span>
								</div>
							</GeoMap.Popup>
						</GeoMap.Marker>
					) : (
						<GeoMap.Marker key={stay.id} at={stay.at} mapKey={stay.id}>
							{stay.price}
						</GeoMap.Marker>
					),
				)}
				<Controls />
			</GeoMap>
		</div>
	);
}

export default {
	stays: () => <StaysMap id="stays-map" />,
	open: () => <StaysMap id="open-stay-map" open />,
	deliveryRoute: () => (
		<div mix={css({ maxInlineSize: "44rem", blockSize: "26rem" })}>
			<form id="area-search" action="/stays" />
			<GeoMap
				id="delivery-map"
				label="Your delivery on Ilha Nova"
				center={ISLAND_CENTER}
				zoom={10}
				basemap={BASEMAP}
				labels={LABELS}
			>
				<GeoMap.Route path={DELIVERY} progress={0.55}>
					<GeoMap.RouteMarker />
				</GeoMap.Route>
				<GeoMap.Marker at={[-32.08, 43.969]} tone="brand" current>
					Home
				</GeoMap.Marker>
				<GeoMap.Area form="area-search">Search this area</GeoMap.Area>
				<Controls />
			</GeoMap>
		</div>
	),
} satisfies Stories;

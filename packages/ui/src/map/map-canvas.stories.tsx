/**
 * A drawn town with the stays pinned on it, a selected one and a courier part of the way along a
 * route; and the same art cropped to one neighborhood.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { MapCanvas } from "./map-canvas.js";

/** The courier's way from the harbour up to the hill. */
const ROUTE = "M70 236 C110 220 130 196 160 186 S230 170 262 132 S300 84 334 70";

/** The stays pinned on the town. */
const STAYS = [
	{ id: "harbour", x: 96, y: 208, price: "$182" },
	{ id: "square", x: 196, y: 150, price: "$240" },
	{ id: "park", x: 118, y: 92, price: "$95" },
	{ id: "hill", x: 318, y: 58, price: "$310" },
];

/** The town: its shore, a park and the streets, in a light and a dark palette. */
function Town() {
	return () => (
		<MapCanvas.Art>
			<rect
				width="400"
				height="300"
				mix={css({ fill: "light-dark(oklch(0.96 0.012 95), oklch(0.27 0.01 95))" })}
			/>
			<path
				d="M0 252 C60 236 90 268 150 270 S250 244 300 262 S370 300 400 288 L400 300 L0 300 Z"
				mix={css({ fill: "light-dark(oklch(0.86 0.06 230), oklch(0.35 0.06 230))" })}
			/>
			<path
				d="M0 268 C70 256 100 282 160 284 S260 262 320 278 S380 296 400 290 L400 300 L0 300 Z"
				mix={css({ fill: "light-dark(oklch(0.8 0.08 230), oklch(0.3 0.06 230))" })}
			/>
			<rect
				x="70"
				y="56"
				width="96"
				height="64"
				rx="14"
				mix={css({ fill: "light-dark(oklch(0.88 0.08 145), oklch(0.36 0.06 145))" })}
			/>
			<g mix={css({ fill: "light-dark(oklch(0.8 0.1 145), oklch(0.43 0.08 145))" })}>
				<circle cx="100" cy="82" r="9" />
				<circle cx="136" cy="96" r="12" />
			</g>
			<g
				mix={css({
					fill: "none",
					stroke: "light-dark(white, oklch(0.4 0.01 95))",
					strokeLinecap: "round",
				})}
			>
				<path d="M0 170 C100 160 180 176 400 140" stroke-width="12" />
				<path d="M210 0 C200 90 214 200 196 252" stroke-width="10" />
				<path d="M40 40 L380 30" stroke-width="7" />
				<path d="M300 0 C310 80 290 180 330 262" stroke-width="7" />
				<path d="M20 224 C80 206 140 214 200 212" stroke-width="6" />
			</g>
		</MapCanvas.Art>
	);
}

export default {
	staysAndRoute: () => (
		<div mix={css({ maxInlineSize: "36rem" })}>
			<MapCanvas label="Stays in Porto Novo">
				<Town />
				<MapCanvas.Route d={ROUTE} done={0.6} />
				<MapCanvas.Marker route={ROUTE} progress={0.6} />
				{STAYS.map((stay) => (
					<MapCanvas.Pin
						key={stay.id}
						x={stay.x}
						y={stay.y}
						href={`#${stay.id}`}
						mapKey={stay.id}
						current={stay.id === "square"}
					>
						{stay.price}
					</MapCanvas.Pin>
				))}
			</MapCanvas>
		</div>
	),
	croppedToPark: () => (
		<div mix={css({ maxInlineSize: "24rem" })}>
			<MapCanvas viewBox="40 30 160 120" label="Meeting point in the park">
				<Town />
				<MapCanvas.Pin x={118} y={88} tone="brand">
					Meet here
				</MapCanvas.Pin>
			</MapCanvas>
		</div>
	),
} satisfies Stories;

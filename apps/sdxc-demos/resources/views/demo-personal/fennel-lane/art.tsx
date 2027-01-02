/**
 * The Gallery's photographs, all drawn: each is a scene of a few flat shapes placed from a
 * seed, so the same photograph always develops the same way, printed in its album's four
 * colours. Scenes are a shore at low tide, an allotment plot, rooftops and a windowsill.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";

import type { Photo } from "~/resources/views/demo-personal/fennel-lane/things";

/** The height of each print shape in a box 100 wide. */
const HEIGHTS: Record<Photo["shape"], number> = { wide: 66, square: 100, tall: 132 };

/**
 * A small deterministic random source, so a seed always draws the same scene.
 *
 * @returns A function giving the next number in [0, 1).
 */
function seeded(seed: number): () => number {
	let state = (seed * 2654435761) >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Rounds a coordinate to one decimal, which keeps the markup short. */
function r(value: number): string {
	return String(Math.round(value * 10) / 10);
}

namespace DrawnPhoto {
	export interface Props {
		photo: Photo;
		/** The album's sky, ground, subject and ink colours. */
		palette: readonly [string, string, string, string];
		/** What the photograph shows, for anyone who cannot see it. */
		label: string;
	}
}

/** One photograph as an SVG print at its shape's proportions, labelled with what it shows. */
export function DrawnPhoto(handle: Handle<DrawnPhoto.Props>) {
	return () => {
		let { label, palette, photo } = handle.props;
		let height = HEIGHTS[photo.shape];
		return (
			<svg
				viewBox={`0 0 100 ${height}`}
				role="img"
				aria-label={label}
				mix={[
					raw({
						display: "block",
						inlineSize: "100%",
						blockSize: "auto",
						aspectRatio: `100 / ${height}`,
					}),
				]}
			>
				<Scene photo={photo} palette={palette} height={height} />
				<rect width="100" height={String(height)} fill="oklch(0.5 0.05 60)" opacity="0.06" />
			</svg>
		);
	};
}

namespace Scene {
	export interface Props {
		photo: Photo;
		palette: readonly [string, string, string, string];
		height: number;
	}
}

/** The shapes of one photograph, chosen by its scene and placed by its seed. */
function Scene(handle: Handle<Scene.Props>) {
	return () => {
		let { height, palette, photo } = handle.props;
		let random = seeded(photo.seed);
		let pick = (min: number, max: number) => min + random() * (max - min);
		let [sky, ground, subject, ink] = palette;
		let horizon = height * pick(0.38, 0.55);
		if (photo.scene === "shore") {
			let ripples = Array.from({ length: 6 }, (_, index) => {
				let y = horizon + 8 + index * ((height - horizon) / 6);
				return (
					<path
						d={`M0 ${r(y)} Q25 ${r(y - pick(1, 4))} 50 ${r(y)} T100 ${r(y)}`}
						fill="none"
						stroke={ink}
						stroke-width="0.6"
						opacity="0.35"
					/>
				);
			});
			let posts = Array.from({ length: 5 }, (_, index) => {
				let x = pick(10, 30) + index * pick(6, 9);
				let y = horizon + 6 + index * 5;
				return <rect x={r(x)} y={r(y)} width="1.6" height={r(4 + index * 2)} fill={ink} />;
			});
			return (
				<>
					<rect width="100" height={String(height)} fill={sky} />
					<circle
						cx={r(pick(55, 85))}
						cy={r(horizon * pick(0.3, 0.6))}
						r="7"
						fill="oklch(0.97 0.02 90)"
						opacity="0.8"
					/>
					<rect y={r(horizon)} width="100" height="6" fill={subject} />
					<rect y={r(horizon + 6)} width="100" height={r(height - horizon)} fill={ground} />
					{ripples}
					{posts}
					<rect x={r(pick(60, 80))} y={r(horizon + 10)} width="1.2" height="4" fill={ink} />
				</>
			);
		}
		if (photo.scene === "plot") {
			let rows = Array.from({ length: 5 }, (_, index) => {
				let y = horizon + 6 + index * ((height - horizon - 6) / 5);
				return (
					<g>
						<path
							d={`M0 ${r(y)} L100 ${r(y - pick(2, 6))}`}
							stroke={ink}
							stroke-width="0.7"
							opacity="0.4"
						/>
						{Array.from({ length: 7 }, (_, plant) => (
							<circle
								cx={r(plant * 15 + pick(2, 8))}
								cy={r(y - 2)}
								r={r(pick(1.4, 3.4))}
								fill={plant % 3 === 0 ? subject : "oklch(0.55 0.11 135)"}
							/>
						))}
					</g>
				);
			});
			let shed = pick(60, 78);
			return (
				<>
					<rect width="100" height={String(height)} fill={sky} />
					<rect y={r(horizon)} width="100" height={r(height - horizon)} fill={ground} />
					<rect x={r(shed)} y={r(horizon - 12)} width="16" height="12" fill={ink} opacity="0.75" />
					<path
						d={`M${r(shed - 1)} ${r(horizon - 12)} L${r(shed + 8)} ${r(horizon - 18)} L${r(shed + 17)} ${r(horizon - 12)} Z`}
						fill={subject}
					/>
					<path
						d={`M${r(pick(14, 24))} ${r(horizon + 4)} l5 -18 l5 18 M${r(pick(30, 40))} ${r(horizon + 4)} l5 -16 l5 16`}
						stroke={ink}
						stroke-width="0.8"
						fill="none"
					/>
					{rows}
				</>
			);
		}
		if (photo.scene === "roofs") {
			let roofs = Array.from({ length: 6 }, (_, index) => {
				let x = index * 18 - pick(0, 8);
				let top = horizon + pick(-6, 10);
				return (
					<g>
						<path
							d={`M${r(x)} ${r(top + 10)} L${r(x + 11)} ${r(top)} L${r(x + 22)} ${r(top + 10)} V${height} H${r(x)} Z`}
							fill={index % 2 === 0 ? ground : subject}
							stroke={ink}
							stroke-width="0.6"
						/>
						{random() > 0.5 ? (
							<rect x={r(x + 14)} y={r(top - 3)} width="3" height="8" fill={ink} />
						) : null}
					</g>
				);
			});
			return (
				<>
					<rect width="100" height={String(height)} fill={sky} />
					<circle cx={r(pick(70, 90))} cy={r(pick(14, 30))} r="5" fill="oklch(0.95 0.06 85)" />
					<circle
						cx={r(pick(10, 30))}
						cy={r(horizon - 4)}
						r="12"
						fill="oklch(0.55 0.08 130)"
						opacity="0.9"
					/>
					{roofs}
				</>
			);
		}
		let sill = height * 0.72;
		return (
			<>
				<rect width="100" height={String(height)} fill={sky} />
				<rect
					x="8"
					y="6"
					width="84"
					height={r(sill - 12)}
					fill="oklch(0.9 0.03 220)"
					stroke={ink}
					stroke-width="1.5"
				/>
				<path
					d={`M50 6 V${r(sill - 6)} M8 ${r((sill - 6) / 2 + 3)} H92`}
					stroke={ink}
					stroke-width="1.2"
				/>
				<rect y={r(sill)} width="100" height={r(height - sill)} fill={ground} />
				<rect
					x={r(pick(14, 24))}
					y={r(sill - 14)}
					width="10"
					height="14"
					fill={subject}
					opacity="0.8"
					stroke={ink}
					stroke-width="0.6"
				/>
				<path d={`M${r(pick(44, 52))} ${r(sill)} h12 l-2 -10 h-8 Z`} fill="oklch(0.6 0.1 35)" />
				<circle cx={r(pick(48, 56))} cy={r(sill - 15)} r="7" fill="oklch(0.55 0.11 135)" />
				<path
					d={`M${r(pick(66, 72))} ${r(sill - 1)} l18 -3`}
					stroke={ink}
					stroke-width="1.6"
					stroke-linecap="round"
				/>
			</>
		);
	};
}

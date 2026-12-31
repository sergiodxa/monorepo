/**
 * The game's own backdrop, drawn for the landing: the ribbon, the stars and the notes drifting
 * over it, behind the hero's stage and the card to play.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { keyframes } from "@sdxc/u/animation";
import { raw } from "@sdxc/u/general";
import { motionSafe } from "@sdxc/u/responsive";

import { sparklePath } from "~/resources/views/encore/card";

/** The music notes drifting up off the stage: where each starts, its size and colour. */
const NOTES = [
	{ x: 0.2, y: 0.78, size: 1.3, color: "var(--encore-coral)" },
	{ x: 0.79, y: 0.62, size: 1.1, color: "var(--encore-gold)" },
	{ x: 0.66, y: 0.9, size: 0.9, color: "var(--encore-violet)" },
] as const;

/**
 * A sparkle's slow twinkle, offset by its place in the row so no two pulse together. Only
 * for readers who allow motion; the others see the sparkles still.
 */
function twinkle(index: number) {
	return [
		keyframes("encore-twinkle", {
			"0%, 100%": { scale: "1", opacity: "1" },
			"50%": { scale: "0.55", opacity: "0.5" },
		}),
		raw({ transformBox: "fill-box", transformOrigin: "center" }),
		motionSafe(
			raw({
				animationName: "encore-twinkle",
				animationDuration: `${2.6 + (index % 3) * 0.7}s`,
				animationDelay: `${-index * 0.9}s`,
				animationTimingFunction: "ease-in-out",
				animationIterationCount: "infinite",
			}),
		),
	];
}

/**
 * A note's drift: it rises and sways a little, fading out at the top, then starts again,
 * offset by its place so the notes never move together. Hidden for readers who ask for less
 * motion, since a still note floating mid-air reads as a mistake.
 */
function floatUp(index: number) {
	return [
		keyframes("encore-note", {
			"0%": { translate: "0 0", rotate: "-8deg", opacity: "0" },
			"15%": { opacity: "0.55" },
			"70%": { opacity: "0.4" },
			"100%": { translate: "1.5rem -9rem", rotate: "10deg", opacity: "0" },
		}),
		raw({ opacity: "0", transformBox: "fill-box", transformOrigin: "center" }),
		motionSafe(
			raw({
				animationName: "encore-note",
				animationDuration: `${7 + index * 1.5}s`,
				animationDelay: `${-index * 2.4}s`,
				animationTimingFunction: "ease-out",
				animationIterationCount: "infinite",
			}),
		),
	];
}

/**
 * The game's backdrop, from the app: oversized ribbons sweeping in from both edges in violet,
 * coral and gold, and six sparkles, over the scheme's gradient and its stage-light glow.
 * Decorative; it slices to whatever the stage's shape is.
 *
 * @param handle Runtime handle, whose id keeps the gradient unique on the page.
 * @returns The render function producing the backdrop.
 */
export function Backdrop(handle: Handle) {
	return () => {
		let id = `encore-backdrop-${handle.id}`;
		let w = 1000;
		let h = 640;
		let ribbons = [-1, 1].map((side) => {
			let x = (fraction: number) => w / 2 + w * fraction * side;
			return {
				key: side,
				d: `M${x(0.68)} -30 C${x(0.22)} ${h * 0.1} ${x(0.78)} ${h * 0.27} ${x(0.47)} ${h * 0.46} C${x(0.12)} ${h * 0.68} ${x(0.8)} ${h * 0.84} ${x(0.66)} ${h + 30}`,
			};
		});
		let sparkles = [
			[0.12, 0.16, 7, "var(--encore-gold)"],
			[0.88, 0.19, 5, "var(--encore-coral)"],
			[0.09, 0.68, 5, "var(--encore-violet)"],
			[0.91, 0.72, 7, "var(--encore-gold)"],
			[0.18, 0.88, 4, "var(--encore-coral)"],
			[0.82, 0.09, 4, "var(--encore-violet)"],
		] as const;
		return (
			<div
				aria-hidden="true"
				mix={[
					raw({
						position: "absolute",
						inset: "0",
						zIndex: "-1",
						background:
							"radial-gradient(closest-side, var(--encore-glow), transparent), var(--encore-backdrop)",
					}),
				]}
			>
				<svg
					viewBox={`0 0 ${w} ${h}`}
					preserveAspectRatio="xMidYMid slice"
					mix={[raw({ position: "absolute", inset: "0", inlineSize: "100%", blockSize: "100%" })]}
				>
					<defs>
						<linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
							<stop offset="0" stopColor="var(--encore-violet)" />
							<stop offset="0.5" stopColor="var(--encore-coral)" />
							<stop offset="1" stopColor="var(--encore-gold)" />
						</linearGradient>
					</defs>
					<g mix={[raw({ opacity: "var(--encore-ribbon-opacity)" })]}>
						{ribbons.map((ribbon) => (
							<path
								key={ribbon.key}
								d={ribbon.d}
								fill="none"
								stroke={`url(#${id})`}
								strokeWidth={30}
								strokeLinecap="round"
							/>
						))}
					</g>
					<g mix={[raw({ opacity: "var(--encore-sparkle-opacity)" })]}>
						{sparkles.map(([x, y, r, color], index) => (
							<path
								key={`${x}-${y}`}
								d={sparklePath(w * x, h * y, r * 1.6)}
								fill={color}
								mix={[twinkle(index)]}
							/>
						))}
					</g>
					{NOTES.map((note, index) => (
						<g
							key={note.x}
							transform={`translate(${w * note.x} ${h * note.y}) scale(${note.size})`}
						>
							<path
								d="M0 0V-22L14 -26V-6M0 0a5 4 0 1 1 -10 0a5 4 0 1 1 10 0ZM14 -6a5 4 0 1 1 -10 0a5 4 0 1 1 10 0Z"
								fill={note.color}
								stroke={note.color}
								strokeWidth={2.5}
								strokeLinejoin="round"
								mix={[floatUp(index)]}
							/>
						</g>
					))}
				</svg>
			</div>
		);
	};
}

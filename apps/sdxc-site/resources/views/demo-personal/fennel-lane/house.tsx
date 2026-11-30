/**
 * The house at No. 9 Fennel Lane drawn as an architectural cutaway in SVG: every room a real,
 * named link whose lamp comes on when pointed at or focused, the porch door swinging ajar and
 * the shed door with it. Motion runs only for visitors who have not asked for less of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";

import type { RoomSlug } from "~/resources/views/demo-personal/fennel-lane/content";

import { room, ROOMS } from "~/resources/views/demo-personal/fennel-lane/content";

/** The outline of every room in the drawing's 1000 by 700 box, shared with the floor-plan locator. */
export const ROOM_SHAPES: Record<RoomSlug, string> = {
	attic: "M318 282 L510 138 L702 282 Z",
	study: "M312 292 H506 V436 H312 Z",
	gallery: "M514 292 H708 V436 H514 Z",
	kitchen: "M312 446 H566 V596 H312 Z",
	porch: "M722 472 L786 432 L850 472 V596 H722 Z",
	workshop: "M44 478 L105 436 L166 478 V596 H44 Z",
	garden: "M178 360 H296 V596 H178 Z",
};

/** The house's own outlines, around the rooms: roof, walls, shed, porch, chimney. */
export const HOUSE_OUTLINE = [
	"M276 290 L510 106 L744 290 Z",
	"M300 286 H720 V606 H300 Z",
	"M30 482 L105 426 L180 482 Z",
	"M44 478 H166 V596 H44 Z",
	"M710 476 L786 426 L862 476 Z",
	"M722 472 H850 V596 H722 Z",
	"M622 150 H656 V220 H622 Z",
] as const;

/** Where each room's name is written on the drawing, and how it is anchored. */
const LABELS: Record<RoomSlug, { x: number; y: number; anchor: "start" | "middle" }> = {
	attic: { x: 510, y: 266, anchor: "middle" },
	study: { x: 322, y: 318, anchor: "start" },
	gallery: { x: 524, y: 318, anchor: "start" },
	kitchen: { x: 322, y: 472, anchor: "start" },
	porch: { x: 786, y: 652, anchor: "middle" },
	workshop: { x: 105, y: 652, anchor: "middle" },
	garden: { x: 232, y: 348, anchor: "middle" },
};

/** Where each room's lamp hangs, and the floor its light falls on. */
const LAMPS: Partial<
	Record<RoomSlug, { x: number; top: number; drop: number; floor: number; spread: number }>
> = {
	study: { x: 410, top: 292, drop: 14, floor: 436, spread: 62 },
	gallery: { x: 612, top: 292, drop: 14, floor: 436, spread: 66 },
	kitchen: { x: 452, top: 446, drop: 16, floor: 596, spread: 70 },
	attic: { x: 566, top: 172, drop: 24, floor: 282, spread: 58 },
	workshop: { x: 96, top: 450, drop: 20, floor: 596, spread: 44 },
};

/** The study's books, spine by spine: width, height and hue, fixed so the shelf never reshuffles. */
const BOOKS = [
	[7, 24, 30],
	[6, 22, 160],
	[9, 26, 70],
	[5, 20, 250],
	[8, 25, 15],
	[6, 23, 120],
	[7, 21, 300],
	[8, 24, 200],
	[6, 26, 45],
	[9, 22, 140],
	[5, 25, 340],
	[7, 20, 85],
	[8, 23, 230],
	[6, 24, 10],
] as const;

/** A room's wall colour: pale plaster by day, a lamplit shade of its hue by night. */
export function wallColour(hue: number): string {
	return `light-dark(oklch(0.92 0.035 ${hue}), oklch(0.36 0.04 ${hue}))`;
}

/** The colour tokens the drawing paints with, each a day and a night value. */
const PALETTE = {
	"--fl-ink": "light-dark(oklch(0.3 0.035 50), oklch(0.14 0.02 50))",
	"--fl-plaster": "light-dark(oklch(0.89 0.035 75), oklch(0.42 0.03 60))",
	"--fl-roof": "light-dark(oklch(0.56 0.1 35), oklch(0.36 0.07 35))",
	"--fl-wood": "light-dark(oklch(0.64 0.07 62), oklch(0.46 0.05 60))",
	"--fl-wood-dark": "light-dark(oklch(0.45 0.06 55), oklch(0.3 0.04 55))",
	"--fl-leaf": "light-dark(oklch(0.58 0.1 135), oklch(0.4 0.07 140))",
	"--fl-leaf-2": "light-dark(oklch(0.7 0.11 118), oklch(0.48 0.08 122))",
	"--fl-ground": "light-dark(oklch(0.85 0.03 70), oklch(0.27 0.02 60))",
	"--fl-paper": "light-dark(oklch(0.98 0.01 85), oklch(0.82 0.02 85))",
	"--fl-glass": "light-dark(oklch(0.9 0.035 230), oklch(0.28 0.04 260))",
	"--fl-glow": "oklch(0.9 0.12 88)",
	"--fl-brass": "oklch(0.76 0.11 85)",
	"--fl-door": "light-dark(oklch(0.46 0.09 160), oklch(0.36 0.07 160))",
	"--fl-dim": "light-dark(oklch(0.35 0.03 260 / 0.1), oklch(0.1 0.03 260 / 0.55))",
	"--fl-label": "light-dark(oklch(0.3 0.035 50), oklch(0.95 0.02 85))",
	"--fl-sun": "light-dark(oklch(0.86 0.11 80), oklch(0.93 0.025 95))",
	"--fl-star": "light-dark(transparent, oklch(0.93 0.02 95))",
} as const;

namespace HouseDrawing {
	export interface Props {
		/** Builds an address under the site, so every room links to its own page. */
		href: (page?: string) => string;
	}
}

/**
 * The cutaway with its caption plaque: the plaque names whichever room is lit, read from the
 * links' own hover and focus by `:has()`, and greets the visitor while none is.
 */
export function HouseDrawing(handle: Handle<HouseDrawing.Props>) {
	return () => {
		let { href } = handle.props;
		return (
			<figure data-slot="fennel-lane-house" mix={[raw({ margin: 0 }), houseStyles()]}>
				<svg
					viewBox="0 50 1000 640"
					role="group"
					aria-label="A cutaway drawing of No. 9 Fennel Lane. Each room is a link."
					mix={[
						raw({ display: "block", inlineSize: "100%", blockSize: "auto", overflow: "visible" }),
					]}
				>
					<HouseDefs />
					<Sky />
					<Shell />
					<Stairs />
					{ROOMS.map((entry) => (
						<RoomLink slug={entry.slug} href={href(entry.slug)} />
					))}
					<Noticeboard href={href("changes")} />
					<Lamppost />
				</svg>
				<figcaption
					mix={[
						raw({
							display: "grid",
							justifyItems: "center",
							marginBlockStart: "0.5rem",
							minBlockSize: "3.25rem",
							textAlign: "center",
						}),
					]}
				>
					<span data-caption="default" mix={[captionText()]}>
						Point at a room, or tab to one, and the light comes on.
					</span>
					{ROOMS.map((entry) => (
						<span
							data-caption={entry.slug}
							aria-hidden="true"
							mix={[captionText(), raw({ display: "none" })]}
						>
							<strong mix={[raw({ fontWeight: 600 })]}>{entry.name}</strong>,{" "}
							{entry.floor.toLowerCase()}: {entry.holds.toLowerCase()}.
						</span>
					))}
					<span
						data-caption="changes"
						aria-hidden="true"
						mix={[captionText(), raw({ display: "none" })]}
					>
						<strong mix={[raw({ fontWeight: 600 })]}>The logbook</strong>, on the gatepost:
						everything that changed in the house.
					</span>
				</figcaption>
			</figure>
		);
	};
}

/** The caption's type: a small italic line, set like a plaque under a drawing. */
function captionText() {
	return raw({
		gridArea: "1 / 1",
		fontStyle: "italic",
		fontSize: "0.95rem",
		color: "var(--ui-neutral-fg-muted)",
		textWrap: "balance",
		maxInlineSize: "40rem",
	});
}

/**
 * The drawing's palette, the lights-off and lights-on states of every room, the doors that
 * swing, and the plaque that names what is lit. Transitions and drifting run only where
 * motion is welcome; the static states are the same everywhere.
 */
function houseStyles() {
	let captions = Object.fromEntries(
		[...ROOMS.map((entry) => entry.slug), "changes"].map((slug) => [
			`&:has(a[data-room="${slug}"]:is(:hover, :focus-visible)) [data-caption="${slug}"]`,
			{ display: "block" },
		]),
	);
	return raw({
		...PALETTE,
		"& .fl-label": {
			fill: "var(--fl-label)",
			fontFamily: "var(--fl-sans)",
			fontSize: "15px",
			fontWeight: 600,
			letterSpacing: "0.14em",
			textTransform: "uppercase",
			paintOrder: "stroke",
			stroke: "var(--fl-halo, transparent)",
			strokeWidth: "6px",
			strokeLinejoin: "round",
			pointerEvents: "none",
		},
		"@media (max-width: 40rem)": {
			"& .fl-label": { fontSize: "30px", letterSpacing: "0.08em" },
			"& .fl-label-small": { fontSize: "24px" },
		},
		"& a": { cursor: "pointer", outline: "none" },
		"& .fl-dim": { opacity: 1 },
		"& .fl-cone, & .fl-ring, & .fl-dust, & .fl-spot": { opacity: 0 },
		"& .fl-steam": { opacity: 0.25 },
		"& .fl-street": { fill: "light-dark(transparent, oklch(0.92 0.13 88 / 0.3))" },
		"& a:is(:hover, :focus-visible) .fl-dim": { opacity: 0 },
		"& a:is(:hover, :focus-visible) :is(.fl-cone, .fl-dust, .fl-spot)": { opacity: 1 },
		"& a:is(:hover, :focus-visible) .fl-steam": { opacity: 0.85 },
		"& a:is(:hover, :focus-visible) .fl-bulb": { fill: "var(--fl-glow)" },
		"& a:focus-visible .fl-ring": { opacity: 1 },
		"& .fl-door, & .fl-shed-door, & .fl-sway, & .fl-flutter": { transformBox: "fill-box" },
		"& .fl-door": { transformOrigin: "left center" },
		"& .fl-shed-door": { transformOrigin: "right center" },
		"& .fl-sway": { transformOrigin: "center bottom" },
		"& .fl-flutter": { transformOrigin: "center top" },
		"& a:is(:hover, :focus-visible) .fl-door": { transform: "skewY(-5deg) scaleX(0.42)" },
		"& a:is(:hover, :focus-visible) .fl-shed-door": { transform: "skewY(5deg) scaleX(0.4)" },
		"& a:is(:hover, :focus-visible) .fl-sway": { transform: "rotate(-2.5deg)" },
		"& a:is(:hover, :focus-visible) .fl-flutter": { transform: "rotate(9deg)" },
		"@media (prefers-reduced-motion: no-preference)": {
			"& :is(.fl-dim, .fl-cone, .fl-dust, .fl-spot, .fl-steam, .fl-bulb)": {
				transition: "opacity 450ms ease, fill 300ms ease",
			},
			"& :is(.fl-door, .fl-shed-door, .fl-sway, .fl-flutter)": {
				transition: "transform 600ms cubic-bezier(0.3, 0.7, 0.2, 1)",
			},
			"& a:is(:hover, :focus-visible) .fl-steam": {
				animation: "fl-rise 2.4s ease-in-out infinite",
			},
			"& a:is(:hover, :focus-visible) .fl-dust": {
				animation: "fl-drift 5s ease-in-out infinite alternate",
			},
		},
		"@keyframes fl-rise": {
			from: { transform: "translateY(4px)" },
			to: { transform: "translateY(-6px)" },
		},
		"@keyframes fl-drift": {
			from: { transform: "translate(0, 0)" },
			to: { transform: "translate(8px, -6px)" },
		},
		...captions,
		"&:has(a[data-room]:is(:hover, :focus-visible)) [data-caption='default']": { display: "none" },
	});
}

/** Gradients and patterns: the lamplight cone, wall hatching, kitchen tiles and pegboard holes. */
function HouseDefs() {
	return () => (
		<defs>
			<linearGradient id="fl-cone" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="oklch(0.95 0.12 90)" stop-opacity="0.85" />
				<stop offset="1" stop-color="oklch(0.9 0.12 85)" stop-opacity="0.05" />
			</linearGradient>
			<radialGradient id="fl-halo">
				<stop offset="0" stop-color="oklch(0.92 0.13 88)" stop-opacity="0.9" />
				<stop offset="1" stop-color="oklch(0.92 0.13 88)" stop-opacity="0" />
			</radialGradient>
			<pattern
				id="fl-hatch"
				width="7"
				height="7"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate(45)"
			>
				<rect width="7" height="7" fill="var(--fl-plaster)" />
				<path d="M0 0 V7" stroke="var(--fl-ink)" stroke-width="1.4" />
			</pattern>
			<pattern id="fl-tile" width="12" height="12" patternUnits="userSpaceOnUse">
				<rect width="12" height="12" fill="var(--fl-paper)" />
				<path d="M0 0 H12 M0 0 V12" stroke="oklch(0.62 0.06 70)" stroke-width="1" />
			</pattern>
			<pattern id="fl-peg" width="8" height="8" patternUnits="userSpaceOnUse">
				<rect width="8" height="8" fill="var(--fl-wood)" />
				<circle cx="4" cy="4" r="1.1" fill="var(--fl-wood-dark)" />
			</pattern>
		</defs>
	);
}

/** The sun by day and the moon and a few stars by night, from one set of shapes. */
function Sky() {
	return () => (
		<g aria-hidden="true">
			<circle cx="118" cy="118" r="36" fill="var(--fl-sun)" />
			{[
				[60, 60],
				[205, 92],
				[860, 70],
				[930, 160],
				[780, 120],
				[330, 60],
			].map(([x, y]) => (
				<circle cx={String(x)} cy={String(y)} r="2.2" fill="var(--fl-star)" />
			))}
			<path
				d="M760 210 q18 -16 36 0 q14 -12 30 2 q16 0 14 14 h-84 q-10 -12 4 -16Z"
				fill="light-dark(oklch(0.97 0.01 90), oklch(0.34 0.02 260))"
				opacity="0.9"
			/>
		</g>
	);
}

/** The house body: roof, chimney, hatched walls and floor slabs, and the ground line. */
function Shell() {
	return () => (
		<g aria-hidden="true">
			<rect x="0" y="604" width="1000" height="96" fill="var(--fl-ground)" />
			<rect
				x="622"
				y="150"
				width="34"
				height="80"
				fill="var(--fl-roof)"
				stroke="var(--fl-ink)"
				stroke-width="3"
			/>
			<rect
				x="616"
				y="144"
				width="46"
				height="10"
				fill="var(--fl-wood-dark)"
				stroke="var(--fl-ink)"
				stroke-width="3"
			/>
			<path
				d="M276 290 L510 106 L744 290 Z"
				fill="var(--fl-roof)"
				stroke="var(--fl-ink)"
				stroke-width="4"
				stroke-linejoin="round"
			/>
			{[0, 1, 2, 3, 4].map((index) => (
				<path
					d={`M${330 + index * 30} ${252 - index * 24} l14 -11 M${690 - index * 30} ${252 - index * 24} l-14 -11`}
					stroke="var(--fl-ink)"
					stroke-width="2"
					opacity="0.4"
				/>
			))}
			<rect
				x="300"
				y="282"
				width="420"
				height="324"
				fill="url(#fl-hatch)"
				stroke="var(--fl-ink)"
				stroke-width="4"
			/>
			<rect x="574" y="446" width="134" height="150" fill="var(--fl-plaster)" />
			<rect x="300" y="596" width="420" height="10" fill="var(--fl-ink)" />
			<path d="M0 604 H1000" stroke="var(--fl-ink)" stroke-width="3" />
			{[40, 110, 380, 470, 900, 955].map((x) => (
				<path
					d={`M${x} 640 l14 -10 M${x + 8} 676 l14 -10`}
					stroke="var(--fl-ink)"
					stroke-width="1.5"
					opacity="0.25"
				/>
			))}
		</g>
	);
}

/** The stairs in the hall, climbing from the front door to the landing. */
function Stairs() {
	return () => {
		let steps = 8;
		let points = ["706,596"];
		for (let index = 0; index < steps; index++) {
			let x = 706 - index * 15;
			let y = 596 - (index + 1) * 18.75;
			points.push(`${x},${y}`, `${x - 15},${y}`);
		}
		points.push("586,470", "682,596");
		return (
			<g aria-hidden="true">
				<polygon
					points={points.join(" ")}
					fill="var(--fl-wood)"
					stroke="var(--fl-ink)"
					stroke-width="2.5"
					stroke-linejoin="round"
				/>
				<path d="M700 560 L590 430" stroke="var(--fl-ink)" stroke-width="2.5" />
				{[0, 1, 2, 3, 4, 5].map((index) => (
					<path
						d={`M${690 - index * 18} ${573 - index * 21} v22`}
						stroke="var(--fl-ink)"
						stroke-width="1.5"
					/>
				))}
			</g>
		);
	};
}

namespace RoomLink {
	export interface Props {
		slug: RoomSlug;
		href: string;
	}
}

/**
 * One room as a link: its walls, its furniture, the dark that lifts when the lamp comes on,
 * the lamp's cone of light, its written name and a dashed outline for keyboard focus.
 */
function RoomLink(handle: Handle<RoomLink.Props>) {
	return () => {
		let { href, slug } = handle.props;
		let entry = room(slug);
		let shape = ROOM_SHAPES[slug];
		let label = LABELS[slug];
		let lamp = LAMPS[slug];
		let outside = slug === "garden" || slug === "porch";
		return (
			<a href={href} data-room={slug} aria-label={`${entry.name}: ${entry.holds}`}>
				<path d={shape} fill={outside ? "transparent" : wallColour(entry.hue)} />
				<Furniture slug={slug} />
				{outside ? null : <path class="fl-dim" d={shape} fill="var(--fl-dim)" />}
				{lamp === undefined ? null : <Lamp {...lamp} />}
				<text
					class="fl-label"
					x={String(label.x)}
					y={String(label.y)}
					text-anchor={label.anchor}
					style={outside || slug === "workshop" ? undefined : `--fl-halo: ${wallColour(entry.hue)}`}
				>
					{entry.label}
				</text>
				<path
					class="fl-ring"
					d={shape}
					fill="none"
					stroke="var(--ui-brand-ring)"
					stroke-width="5"
					stroke-dasharray="10 7"
				/>
			</a>
		);
	};
}

namespace Lamp {
	export interface Props {
		x: number;
		top: number;
		drop: number;
		floor: number;
		spread: number;
	}
}

/** A pendant lamp on its cord and the cone of light it throws to the floor when lit. */
function Lamp(handle: Handle<Lamp.Props>) {
	return () => {
		let { drop, floor, spread, top, x } = handle.props;
		let y = top + drop;
		return (
			<g>
				<path
					class="fl-cone"
					d={`M${x - 8} ${y + 5} L${x + 8} ${y + 5} L${x + spread} ${floor} L${x - spread} ${floor} Z`}
					fill="url(#fl-cone)"
				/>
				<path d={`M${x} ${top} V${y}`} stroke="var(--fl-ink)" stroke-width="1.5" />
				<path
					d={`M${x - 10} ${y + 6} L${x + 10} ${y + 6} L${x + 5} ${y - 1} L${x - 5} ${y - 1} Z`}
					fill="var(--fl-wood-dark)"
					stroke="var(--fl-ink)"
					stroke-width="1.5"
				/>
				<circle class="fl-bulb" cx={String(x)} cy={String(y + 7)} r="3.2" fill="var(--fl-paper)" />
			</g>
		);
	};
}

namespace Furniture {
	export interface Props {
		slug: RoomSlug;
	}
}

/** What each room holds, drawn in a few flat shapes so the room reads at a glance. */
function Furniture(handle: Handle<Furniture.Props>) {
	return () => {
		let drawings: Record<RoomSlug, () => RemixNode> = {
			study: () => <StudyFurniture />,
			gallery: () => <GalleryFurniture />,
			attic: () => <AtticFurniture />,
			kitchen: () => <KitchenFurniture />,
			porch: () => <PorchFront />,
			workshop: () => <Shed />,
			garden: () => <GardenBeds />,
		};
		return <g aria-hidden="true">{drawings[handle.props.slug]()}</g>;
	};
}

/** A window on a back wall, its glass the sky outside. */
function Window(handle: Handle<{ x: number; y: number; width: number; height: number }>) {
	return () => {
		let { height, width, x, y } = handle.props;
		return (
			<g>
				<rect
					x={String(x)}
					y={String(y)}
					width={String(width)}
					height={String(height)}
					fill="var(--fl-glass)"
					stroke="var(--fl-ink)"
					stroke-width="2.5"
				/>
				<path
					d={`M${x + width / 2} ${y} V${y + height} M${x} ${y + height / 2} H${x + width}`}
					stroke="var(--fl-ink)"
					stroke-width="2"
				/>
				<rect
					x={String(x - 4)}
					y={String(y + height)}
					width={String(width + 8)}
					height="4"
					fill="var(--fl-wood)"
					stroke="var(--fl-ink)"
					stroke-width="1.5"
				/>
			</g>
		);
	};
}

/** The study: a full bookcase, a desk under the window and a green-shaded reading lamp. */
function StudyFurniture() {
	return () => {
		let shelves = [358, 388, 414];
		let x = 326;
		let spines: RemixNode[] = [];
		let row = 0;
		for (let [width, height, hue] of BOOKS) {
			if (x + width > 384) {
				row++;
				x = 326;
			}
			if (row > 2) break;
			let base = (shelves[row] ?? 414) - 1;
			spines.push(
				<rect
					x={String(x)}
					y={String(base - height)}
					width={String(width)}
					height={String(height)}
					fill={`oklch(0.55 0.08 ${hue})`}
					stroke="var(--fl-ink)"
					stroke-width="0.8"
				/>,
			);
			x += width + 1;
		}
		return (
			<g>
				<Window x={424} y={322} width={54} height={52} />
				<rect
					x="322"
					y="328"
					width="66"
					height="108"
					fill="var(--fl-wood-dark)"
					stroke="var(--fl-ink)"
					stroke-width="2"
				/>
				{spines}
				{shelves.map((y) => (
					<rect x="322" y={String(y - 1)} width="66" height="3" fill="var(--fl-wood)" />
				))}
				<rect
					x="404"
					y="396"
					width="94"
					height="6"
					fill="var(--fl-wood)"
					stroke="var(--fl-ink)"
					stroke-width="1.5"
				/>
				<path d="M410 402 V436 M492 402 V436" stroke="var(--fl-ink)" stroke-width="3" />
				<rect
					x="420"
					y="389"
					width="24"
					height="7"
					fill="var(--fl-paper)"
					stroke="var(--fl-ink)"
					stroke-width="1"
				/>
				<path
					d="M482 396 V384 M474 384 H492 L488 377 H478 Z"
					fill="oklch(0.5 0.1 160)"
					stroke="var(--fl-ink)"
					stroke-width="1.5"
				/>
				<path
					d="M452 414 H474 M472 388 V436 M456 414 V436"
					stroke="var(--fl-ink)"
					stroke-width="3"
					fill="none"
				/>
			</g>
		);
	};
}

/** The gallery: a picture rail with frames hung from it, spotlit, and a bench to look from. */
function GalleryFurniture() {
	return () => {
		let frames = [
			{ x: 528, y: 324, w: 46, h: 58 },
			{ x: 590, y: 318, w: 72, h: 50 },
			{ x: 676, y: 330, w: 22, h: 30 },
			{ x: 600, y: 376, w: 40, h: 26 },
		];
		return (
			<g>
				<path d="M514 306 H708" stroke="var(--fl-wood-dark)" stroke-width="3" />
				{frames.map((frame) => (
					<g>
						<path
							class="fl-spot"
							d={`M${frame.x + frame.w / 2 - 3} 306 L${frame.x + frame.w / 2 + 3} 306 L${frame.x + frame.w + 4} ${frame.y + frame.h} L${frame.x - 4} ${frame.y + frame.h} Z`}
							fill="url(#fl-cone)"
						/>
						<path
							d={`M${frame.x + frame.w / 2} 306 L${frame.x + 4} ${frame.y} M${frame.x + frame.w / 2} 306 L${frame.x + frame.w - 4} ${frame.y}`}
							stroke="var(--fl-ink)"
							stroke-width="0.8"
						/>
						<rect
							x={String(frame.x)}
							y={String(frame.y)}
							width={String(frame.w)}
							height={String(frame.h)}
							fill="var(--fl-wood)"
							stroke="var(--fl-ink)"
							stroke-width="2"
						/>
						<rect
							x={String(frame.x + 4)}
							y={String(frame.y + 4)}
							width={String(frame.w - 8)}
							height={String(frame.h - 8)}
							fill="var(--fl-glass)"
						/>
						<path
							d={`M${frame.x + 4} ${frame.y + frame.h - 4} L${frame.x + frame.w * 0.4} ${frame.y + frame.h * 0.55} L${frame.x + frame.w * 0.62} ${frame.y + frame.h * 0.7} L${frame.x + frame.w - 4} ${frame.y + frame.h * 0.45} V${frame.y + frame.h - 4} Z`}
							fill="var(--fl-leaf)"
						/>
					</g>
				))}
				<rect
					x="560"
					y="414"
					width="92"
					height="6"
					fill="var(--fl-wood)"
					stroke="var(--fl-ink)"
					stroke-width="1.5"
				/>
				<path d="M566 420 V436 M646 420 V436" stroke="var(--fl-ink)" stroke-width="3" />
				<rect
					x="684"
					y="416"
					width="16"
					height="20"
					fill="var(--fl-roof)"
					stroke="var(--fl-ink)"
					stroke-width="1.5"
				/>
				<path
					d="M692 416 C680 400 684 392 692 384 C700 392 704 400 692 416 Z"
					fill="var(--fl-leaf)"
					stroke="var(--fl-ink)"
					stroke-width="1"
				/>
			</g>
		);
	};
}

/** The attic: a round window under the ridge, a collar beam, stacked boxes and a trunk. */
function AtticFurniture() {
	return () => (
		<g>
			<path d="M450 183 H570" stroke="var(--fl-wood-dark)" stroke-width="6" />
			<circle
				cx="510"
				cy="212"
				r="15"
				fill="var(--fl-glass)"
				stroke="var(--fl-ink)"
				stroke-width="2.5"
			/>
			<path d="M495 212 H525 M510 197 V227" stroke="var(--fl-ink)" stroke-width="1.5" />
			{[
				[372, 252, 40, 30],
				[398, 230, 34, 22],
				[416, 256, 34, 26],
			].map(([x, y, w, h]) => (
				<g>
					<rect
						x={String(x)}
						y={String(y)}
						width={String(w)}
						height={String(h)}
						fill="oklch(0.72 0.08 70)"
						stroke="var(--fl-ink)"
						stroke-width="1.8"
					/>
					<path
						d={`M${(x ?? 0) + (w ?? 0) / 2} ${y} v${(h ?? 0) / 3}`}
						stroke="oklch(0.55 0.06 70)"
						stroke-width="3"
					/>
				</g>
			))}
			<rect
				x="576"
				y="256"
				width="62"
				height="26"
				fill="var(--fl-wood-dark)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<path
				d="M576 256 Q607 240 638 256"
				fill="var(--fl-wood)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<path d="M592 249 V282 M622 249 V282" stroke="var(--fl-brass)" stroke-width="3" />
			{[
				[540, 214],
				[588, 226],
				[556, 240],
				[604, 206],
			].map(([x, y]) => (
				<circle class="fl-dust" cx={String(x)} cy={String(y)} r="1.6" fill="var(--fl-glow)" />
			))}
		</g>
	);
}

/** The kitchen: tiles, a counter and stove with a steaming pot, jars on a shelf and pans on a rail. */
function KitchenFurniture() {
	return () => (
		<g>
			<Window x={500} y={466} width={54} height={54} />
			<rect x="312" y="526" width="180" height="30" fill="url(#fl-tile)" />
			<rect
				x="312"
				y="558"
				width="180"
				height="38"
				fill="var(--fl-wood)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<rect
				x="310"
				y="553"
				width="184"
				height="6"
				fill="var(--fl-wood-dark)"
				stroke="var(--fl-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M350 562 V592 M440 562 V592 M470 562 V592"
				stroke="var(--fl-ink)"
				stroke-width="1.5"
			/>
			<rect
				x="380"
				y="559"
				width="50"
				height="37"
				fill="oklch(0.4 0.02 60)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<rect x="388" y="568" width="34" height="18" fill="oklch(0.28 0.02 60)" />
			<path
				d="M388 536 H420 V552 Q404 556 388 552 Z"
				fill="oklch(0.55 0.1 30)"
				stroke="var(--fl-ink)"
				stroke-width="1.8"
			/>
			<path d="M386 536 H422" stroke="var(--fl-ink)" stroke-width="3" />
			<path
				class="fl-steam"
				d="M396 530 q-6 -8 0 -16 q6 -8 0 -16 M406 530 q-6 -8 0 -16 q6 -8 0 -16 M416 530 q-6 -8 0 -16"
				stroke="var(--fl-paper)"
				stroke-width="2.5"
				fill="none"
				stroke-linecap="round"
			/>
			<path d="M322 494 H430" stroke="var(--fl-wood-dark)" stroke-width="4" />
			{[
				[326, 14, 70],
				[344, 12, 30],
				[360, 16, 120],
				[380, 12, 50],
				[396, 14, 10],
				[414, 12, 90],
			].map(([x, h, hue]) => (
				<g>
					<rect
						x={String(x)}
						y={String(492 - (h ?? 0))}
						width="12"
						height={String(h)}
						fill={`oklch(0.72 0.1 ${hue})`}
						stroke="var(--fl-ink)"
						stroke-width="1.2"
					/>
					<rect
						x={String((x ?? 0) - 1)}
						y={String(489 - (h ?? 0))}
						width="14"
						height="4"
						fill="var(--fl-wood-dark)"
					/>
				</g>
			))}
			<path d="M442 478 H492" stroke="var(--fl-ink)" stroke-width="2" />
			{[452, 470, 486].map((x, index) => (
				<g>
					<path d={`M${x} 478 V${486 + index * 2}`} stroke="var(--fl-ink)" stroke-width="1.2" />
					<circle
						cx={String(x)}
						cy={String(494 + index * 2)}
						r={String(7 - index)}
						fill="oklch(0.5 0.03 60)"
						stroke="var(--fl-ink)"
						stroke-width="1.5"
					/>
				</g>
			))}
			{[506, 524, 540].map((x) => (
				<g>
					<rect x={String(x)} y="512" width="9" height="8" fill="var(--fl-roof)" />
					<circle cx={String(x + 4.5)} cy="508" r="5" fill="var(--fl-leaf-2)" />
				</g>
			))}
			<rect
				x="504"
				y="556"
				width="56"
				height="5"
				fill="var(--fl-wood)"
				stroke="var(--fl-ink)"
				stroke-width="1.5"
			/>
			<path d="M510 561 V596 M554 561 V596" stroke="var(--fl-ink)" stroke-width="3" />
			<path
				d="M520 556 Q532 544 544 556 Z"
				fill="var(--fl-paper)"
				stroke="var(--fl-ink)"
				stroke-width="1.5"
			/>
		</g>
	);
}

/** The front porch: a gabled hood, a green front door that swings ajar, the number 9 and a lantern. */
function PorchFront() {
	return () => (
		<g>
			<rect
				x="722"
				y="472"
				width="128"
				height="124"
				fill="var(--fl-plaster)"
				stroke="var(--fl-ink)"
				stroke-width="3"
			/>
			<rect
				x="722"
				y="574"
				width="128"
				height="22"
				fill="var(--fl-roof)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<path
				d="M708 478 L786 424 L864 478 L852 482 L786 438 L720 482 Z"
				fill="var(--fl-roof)"
				stroke="var(--fl-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<path
				d="M764 500 A22 22 0 0 1 808 500 Z"
				fill="var(--fl-glow)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<rect
				x="764"
				y="500"
				width="44"
				height="96"
				fill="oklch(0.86 0.12 85)"
				stroke="var(--fl-ink)"
				stroke-width="2.5"
			/>
			<g class="fl-door">
				<rect
					x="764"
					y="500"
					width="44"
					height="96"
					fill="var(--fl-door)"
					stroke="var(--fl-ink)"
					stroke-width="2.5"
				/>
				<rect
					x="771"
					y="508"
					width="30"
					height="34"
					fill="none"
					stroke="var(--fl-ink)"
					stroke-width="1.5"
					opacity="0.6"
				/>
				<rect
					x="771"
					y="550"
					width="30"
					height="38"
					fill="none"
					stroke="var(--fl-ink)"
					stroke-width="1.5"
					opacity="0.6"
				/>
				<circle cx="800" cy="548" r="2.6" fill="var(--fl-brass)" />
			</g>
			<rect
				x="816"
				y="502"
				width="22"
				height="24"
				rx="2"
				fill="var(--fl-brass)"
				stroke="var(--fl-ink)"
				stroke-width="1.5"
			/>
			<text
				x="827"
				y="520"
				text-anchor="middle"
				font-size="16"
				font-weight="700"
				fill="var(--fl-ink)"
				font-family="Georgia, serif"
			>
				9
			</text>
			<path d="M742 520 h-8 v-6" stroke="var(--fl-ink)" stroke-width="2" fill="none" />
			<circle cx="736" cy="530" r="16" fill="url(#fl-halo)" />
			<rect
				x="731"
				y="522"
				width="10"
				height="16"
				fill="var(--fl-glow)"
				stroke="var(--fl-ink)"
				stroke-width="1.8"
			/>
			<rect
				x="828"
				y="574"
				width="16"
				height="22"
				fill="var(--fl-wood-dark)"
				stroke="var(--fl-ink)"
				stroke-width="1.5"
			/>
			<path
				d="M836 574 C824 560 828 550 836 544 C844 550 848 560 836 574 Z M836 574 C846 566 852 566 856 560"
				fill="var(--fl-leaf)"
				stroke="var(--fl-ink)"
				stroke-width="1.2"
			/>
			<rect
				x="750"
				y="596"
				width="72"
				height="8"
				fill="var(--fl-plaster)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<rect
				x="742"
				y="604"
				width="88"
				height="8"
				fill="var(--fl-plaster)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
		</g>
	);
}

/** The workshop shed: a pegboard of tools, a bench with the proofing box on it, a door that opens. */
function Shed() {
	return () => (
		<g>
			<path
				d="M30 482 L105 426 L180 482 L170 486 L105 438 L40 486 Z"
				fill="var(--fl-roof)"
				stroke="var(--fl-ink)"
				stroke-width="2.5"
				stroke-linejoin="round"
			/>
			<rect
				x="56"
				y="494"
				width="62"
				height="42"
				fill="url(#fl-peg)"
				stroke="var(--fl-ink)"
				stroke-width="1.5"
			/>
			<path d="M66 500 v18 M62 500 h8" stroke="var(--fl-ink)" stroke-width="3" />
			<path
				d="M82 500 l14 0 l0 26 l-14 -26"
				fill="oklch(0.72 0.02 250)"
				stroke="var(--fl-ink)"
				stroke-width="1.4"
			/>
			<circle cx="108" cy="512" r="6" fill="none" stroke="var(--fl-ink)" stroke-width="2.4" />
			<rect
				x="48"
				y="552"
				width="90"
				height="6"
				fill="var(--fl-wood)"
				stroke="var(--fl-ink)"
				stroke-width="1.5"
			/>
			<path d="M54 558 V596 M132 558 V596" stroke="var(--fl-ink)" stroke-width="3" />
			<rect
				x="100"
				y="536"
				width="32"
				height="16"
				fill="oklch(0.8 0.04 70)"
				stroke="var(--fl-ink)"
				stroke-width="1.5"
			/>
			<circle cx="126" cy="544" r="2" fill="oklch(0.6 0.18 30)" />
			<rect
				x="60"
				y="542"
				width="20"
				height="10"
				fill="var(--fl-paper)"
				stroke="var(--fl-ink)"
				stroke-width="1"
			/>
			<rect
				class="fl-shed-door"
				x="140"
				y="500"
				width="26"
				height="96"
				fill="var(--fl-wood-dark)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<rect
				x="44"
				y="478"
				width="122"
				height="118"
				fill="none"
				stroke="var(--fl-ink)"
				stroke-width="3"
			/>
		</g>
	);
}

/** The garden: a tree that sways, raised beds of fennel and cabbages, and a sunflower against the wall. */
function GardenBeds() {
	return () => (
		<g>
			<rect
				x="224"
				y="470"
				width="12"
				height="134"
				fill="var(--fl-wood-dark)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<g class="fl-sway">
				<circle
					cx="230"
					cy="422"
					r="46"
					fill="var(--fl-leaf)"
					stroke="var(--fl-ink)"
					stroke-width="2.5"
				/>
				<circle
					cx="200"
					cy="446"
					r="28"
					fill="var(--fl-leaf-2)"
					stroke="var(--fl-ink)"
					stroke-width="2.5"
				/>
				<circle
					cx="262"
					cy="448"
					r="26"
					fill="var(--fl-leaf-2)"
					stroke="var(--fl-ink)"
					stroke-width="2.5"
				/>
				<circle cx="244" cy="404" r="3" fill="oklch(0.62 0.17 30)" />
				<circle cx="212" cy="430" r="3" fill="oklch(0.62 0.17 30)" />
			</g>
			<g class="fl-sway">
				<path d="M286 596 V500" stroke="var(--fl-leaf)" stroke-width="3" />
				<circle
					cx="286"
					cy="496"
					r="9"
					fill="oklch(0.82 0.15 90)"
					stroke="var(--fl-ink)"
					stroke-width="1.8"
				/>
				<circle cx="286" cy="496" r="4" fill="var(--fl-wood-dark)" />
			</g>
			<rect
				x="180"
				y="574"
				width="112"
				height="22"
				fill="var(--fl-wood)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			{[190, 206, 222].map((x) => (
				<path
					d={`M${x} 574 q-6 -18 -2 -30 M${x} 574 q4 -20 10 -26 M${x} 574 q0 -22 2 -34`}
					stroke="var(--fl-leaf-2)"
					stroke-width="2"
					fill="none"
				/>
			))}
			{[248, 270].map((x) => (
				<circle
					cx={String(x)}
					cy="566"
					r="10"
					fill="var(--fl-leaf)"
					stroke="var(--fl-ink)"
					stroke-width="1.8"
				/>
			))}
		</g>
	);
}

/** The noticeboard on the gatepost, papered with what changed; it links to the logbook. */
function Noticeboard(handle: Handle<{ href: string }>) {
	return () => (
		<a
			href={handle.props.href}
			data-room="changes"
			aria-label="The logbook: what changed in the house"
		>
			<rect x="862" y="416" width="110" height="196" fill="transparent" />
			<rect
				x="910"
				y="470"
				width="12"
				height="134"
				fill="var(--fl-wood-dark)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<path
				d="M868 442 L916 420 L964 442 Z"
				fill="var(--fl-roof)"
				stroke="var(--fl-ink)"
				stroke-width="2"
				stroke-linejoin="round"
			/>
			<rect
				x="876"
				y="442"
				width="80"
				height="54"
				fill="oklch(0.68 0.08 65)"
				stroke="var(--fl-ink)"
				stroke-width="2.5"
			/>
			<rect
				x="884"
				y="450"
				width="24"
				height="20"
				fill="var(--fl-paper)"
				stroke="var(--fl-ink)"
				stroke-width="1"
				transform="rotate(-4 896 460)"
			/>
			<rect
				x="914"
				y="452"
				width="30"
				height="24"
				fill="var(--fl-paper)"
				stroke="var(--fl-ink)"
				stroke-width="1"
			/>
			<path d="M918 460 h22 M918 466 h16" stroke="var(--fl-ink)" stroke-width="1" />
			<rect
				class="fl-flutter"
				x="892"
				y="474"
				width="22"
				height="16"
				fill="oklch(0.9 0.07 95)"
				stroke="var(--fl-ink)"
				stroke-width="1"
			/>
			<circle cx="903" cy="476" r="1.8" fill="oklch(0.55 0.18 25)" />
			<text class="fl-label fl-label-small" x="916" y="652" text-anchor="middle">
				Logbook
			</text>
			<path
				class="fl-ring"
				d="M862 414 H972 V612 H862 Z"
				fill="none"
				stroke="var(--ui-brand-ring)"
				stroke-width="5"
				stroke-dasharray="10 7"
			/>
		</a>
	);
}

/** The streetlamp at the end of the lane, lit after dark. */
function Lamppost() {
	return () => (
		<g aria-hidden="true">
			<rect x="982" y="370" width="6" height="234" fill="var(--fl-ink)" />
			<circle class="fl-street" cx="985" cy="378" r="30" />
			<path
				d="M975 364 H995 L991 384 H979 Z"
				fill="var(--fl-glow)"
				stroke="var(--fl-ink)"
				stroke-width="2"
			/>
			<path d="M972 364 L985 354 L998 364 Z" fill="var(--fl-ink)" />
		</g>
	);
}

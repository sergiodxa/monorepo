/**
 * Hesper Vane's book covers and the spines on her shelves, drawn in SVG and CSS. Each cover
 * is designed like an independent press's jacket for that one book (its own ground, mark and
 * type arrangement), so the library reads as a run of distinct books rather than tiles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";

import type { Book, CoverDesign } from "~/resources/views/demo-personal/hesper-vane/data";

import { SERIF } from "~/resources/views/demo-personal/hesper-vane/theme";

namespace Cover {
	export interface Props {
		design: CoverDesign;
		/**
		 * The cover's accessible name, such as "Cover of The Weir at Hollin"; none hides the
		 * drawing from assistive tech, for a cover beside its own title.
		 */
		label?: string;
		/** A `data-slot` for the case study to point at. */
		slot?: string;
	}
}

/**
 * One book's cover at a 2:3 ratio, as wide as its container. The art is fixed per book, so
 * it keeps its own colours on any paper the reader picks.
 */
export function Cover(handle: Handle<Cover.Props>) {
	return () => {
		let { design, label, slot } = handle.props;
		return (
			<svg
				viewBox="0 0 200 300"
				role={label === undefined ? undefined : "img"}
				aria-label={label}
				aria-hidden={label === undefined ? "true" : undefined}
				data-slot={slot}
				mix={[
					raw({
						display: "block",
						inlineSize: "100%",
						blockSize: "auto",
						aspectRatio: "2 / 3",
						boxShadow:
							"0 1px 1px oklch(0.2 0.02 60 / 0.18), 0 10px 24px -12px oklch(0.2 0.02 60 / 0.45)",
						borderRadius: "1px 3px 3px 1px",
					}),
				]}
			>
				{design === "weir" ? <WeirArt /> : null}
				{design === "meridian" ? <MeridianArt /> : null}
				{design === "moths" ? <MothsArt /> : null}
				{design === "bell" ? <BellArt /> : null}
				{design === "lighthouse" ? <LighthouseArt /> : null}
				<rect x="0" y="0" width="6" height="300" fill="oklch(0 0 0 / 0.14)" />
			</svg>
		);
	};
}

/**
 * The Weir at Hollin: a dark river ground ruled with water lines, a stepped weir crossing it,
 * one cinnabar lantern, and the title cut in wide capitals over an italic second line.
 */
function WeirArt() {
	return () => {
		let lines = Array.from({ length: 14 }, (_, index) => 168 + index * 8.5);
		return (
			<g>
				<rect width="200" height="300" fill="oklch(0.27 0.04 195)" />
				{lines.map((y, index) => (
					<path
						d={`M0 ${y} Q 50 ${y - 2.5} 100 ${y} T 200 ${y}`}
						fill="none"
						stroke="oklch(0.62 0.05 190)"
						stroke-opacity={String(0.18 + (index % 4) * 0.08)}
						stroke-width="0.8"
					/>
				))}
				<path
					d="M0 206 L58 206 L58 214 L96 214 L96 222 L200 222"
					fill="none"
					stroke="oklch(0.9 0.02 85)"
					stroke-width="2.2"
				/>
				<circle cx="142" cy="196" r="14" fill="oklch(0.66 0.17 35 / 0.18)" />
				<circle cx="142" cy="196" r="4.5" fill="oklch(0.68 0.17 35)" />
				<line x1="142" y1="200.5" x2="142" y2="222" stroke="oklch(0.9 0.02 85)" stroke-width="1" />
				<text
					x="100"
					y="62"
					text-anchor="middle"
					fill="oklch(0.94 0.02 85)"
					font-family={SERIF}
					font-size="25"
					letter-spacing="5"
				>
					THE WEIR
				</text>
				<text
					x="100"
					y="92"
					text-anchor="middle"
					fill="oklch(0.94 0.02 85)"
					font-family={SERIF}
					font-size="21"
					font-style="italic"
				>
					at Hollin
				</text>
				<line x1="84" y1="110" x2="116" y2="110" stroke="oklch(0.68 0.17 35)" stroke-width="1.2" />
				<text
					x="100"
					y="278"
					text-anchor="middle"
					fill="oklch(0.86 0.02 85)"
					font-family={SERIF}
					font-size="10"
					letter-spacing="3.5"
				>
					HESPER VANE
				</text>
			</g>
		);
	};
}

/**
 * Small Hours at the Meridian: midnight blue in a double gold rule, a clock face whose two
 * sets of hands disagree, and the title in an italic over spaced capitals.
 */
function MeridianArt() {
	return () => {
		let ticks = Array.from({ length: 12 }, (_, index) => (index * Math.PI) / 6);
		return (
			<g>
				<rect width="200" height="300" fill="oklch(0.24 0.055 268)" />
				<rect
					x="12"
					y="12"
					width="176"
					height="276"
					fill="none"
					stroke="oklch(0.8 0.1 85)"
					stroke-width="0.8"
				/>
				<rect
					x="16"
					y="16"
					width="168"
					height="268"
					fill="none"
					stroke="oklch(0.8 0.1 85)"
					stroke-width="0.4"
				/>
				<circle cx="100" cy="168" r="52" fill="none" stroke="oklch(0.8 0.1 85)" stroke-width="1" />
				<circle
					cx="100"
					cy="168"
					r="46"
					fill="none"
					stroke="oklch(0.8 0.1 85 / 0.4)"
					stroke-width="0.5"
				/>
				{ticks.map((angle) => (
					<line
						x1={String(100 + Math.sin(angle) * 40)}
						y1={String(168 - Math.cos(angle) * 40)}
						x2={String(100 + Math.sin(angle) * 45)}
						y2={String(168 - Math.cos(angle) * 45)}
						stroke="oklch(0.8 0.1 85)"
						stroke-width="1.2"
					/>
				))}
				<line
					x1="100"
					y1="168"
					x2="128"
					y2="152"
					stroke="oklch(0.8 0.1 85 / 0.35)"
					stroke-width="1.6"
				/>
				<line
					x1="100"
					y1="168"
					x2="96"
					y2="132"
					stroke="oklch(0.8 0.1 85 / 0.35)"
					stroke-width="1"
				/>
				<line x1="100" y1="168" x2="124" y2="180" stroke="oklch(0.86 0.1 85)" stroke-width="2" />
				<line x1="100" y1="168" x2="100" y2="128" stroke="oklch(0.86 0.1 85)" stroke-width="1.2" />
				<circle cx="100" cy="168" r="2.4" fill="oklch(0.86 0.1 85)" />
				<text
					x="100"
					y="66"
					text-anchor="middle"
					fill="oklch(0.92 0.04 85)"
					font-family={SERIF}
					font-size="27"
					font-style="italic"
				>
					Small Hours
				</text>
				<text
					x="100"
					y="88"
					text-anchor="middle"
					fill="oklch(0.8 0.1 85)"
					font-family={SERIF}
					font-size="10"
					letter-spacing="4"
				>
					AT THE MERIDIAN
				</text>
				<text
					x="100"
					y="262"
					text-anchor="middle"
					fill="oklch(0.92 0.04 85)"
					font-family={SERIF}
					font-size="10"
					letter-spacing="3.5"
				>
					HESPER VANE
				</text>
			</g>
		);
	};
}

/**
 * A Grammar of Moths: a bone-white specimen card, a moth drawn as one wing and its mirror with
 * cinnabar eyespots, and the title stacked like a museum label.
 */
function MothsArt() {
	return () => {
		let wing =
			"M100 150 C 86 118, 52 96, 30 108 C 18 116, 26 140, 46 150 C 30 158, 26 184, 44 192 C 62 198, 86 178, 100 160 Z";
		return (
			<g>
				<rect width="200" height="300" fill="oklch(0.93 0.02 85)" />
				<rect
					x="18"
					y="18"
					width="164"
					height="264"
					fill="none"
					stroke="oklch(0.35 0.04 55)"
					stroke-width="0.6"
				/>
				<g fill="oklch(0.42 0.05 55)">
					<path d={wing} />
					<path d={wing} transform="translate(200 0) scale(-1 1)" />
				</g>
				<g fill="none" stroke="oklch(0.85 0.03 80)" stroke-width="0.7">
					<path d="M98 152 C 80 134, 58 118, 38 116" />
					<path d="M98 156 C 76 164, 54 176, 46 186" />
					<path d="M102 152 C 120 134, 142 118, 162 116" />
					<path d="M102 156 C 124 164, 146 176, 154 186" />
				</g>
				<circle cx="56" cy="128" r="7" fill="oklch(0.62 0.16 35)" />
				<circle cx="56" cy="128" r="2.6" fill="oklch(0.93 0.02 85)" />
				<circle cx="144" cy="128" r="7" fill="oklch(0.62 0.16 35)" />
				<circle cx="144" cy="128" r="2.6" fill="oklch(0.93 0.02 85)" />
				<rect x="97.5" y="136" width="5" height="40" rx="2.5" fill="oklch(0.3 0.04 55)" />
				<path
					d="M99 137 C 96 128, 90 122, 84 120 M101 137 C 104 128, 110 122, 116 120"
					stroke="oklch(0.3 0.04 55)"
					stroke-width="0.8"
					fill="none"
				/>
				<text
					x="100"
					y="58"
					text-anchor="middle"
					fill="oklch(0.3 0.04 55)"
					font-family={SERIF}
					font-size="13"
					letter-spacing="6"
				>
					A GRAMMAR
				</text>
				<text
					x="100"
					y="74"
					text-anchor="middle"
					fill="oklch(0.55 0.14 35)"
					font-family={SERIF}
					font-size="13"
					font-style="italic"
				>
					of
				</text>
				<text
					x="100"
					y="232"
					text-anchor="middle"
					fill="oklch(0.3 0.04 55)"
					font-family={SERIF}
					font-size="30"
					letter-spacing="9"
				>
					MOTHS
				</text>
				<text
					x="100"
					y="262"
					text-anchor="middle"
					fill="oklch(0.45 0.04 55)"
					font-family={SERIF}
					font-size="9"
					letter-spacing="3"
				>
					HESPER VANE · LETTERS
				</text>
			</g>
		);
	};
}

/** The Bellfounder's Apprentice: an ochre chapbook with a black bell and a struck note. */
function BellArt() {
	return () => (
		<g>
			<rect width="200" height="300" fill="oklch(0.74 0.12 75)" />
			<path
				d="M100 92 C 80 92, 72 108, 72 132 C 72 160, 66 178, 54 192 L 146 192 C 134 178, 128 160, 128 132 C 128 108, 120 92, 100 92 Z"
				fill="oklch(0.22 0.02 60)"
			/>
			<rect x="94" y="82" width="12" height="12" rx="3" fill="oklch(0.22 0.02 60)" />
			<circle cx="100" cy="200" r="7" fill="oklch(0.22 0.02 60)" />
			<g fill="none" stroke="oklch(0.22 0.02 60)" stroke-width="1">
				<path d="M40 150 C 34 160, 34 172, 40 182" />
				<path d="M30 144 C 22 158, 22 176, 30 190" />
				<path d="M160 150 C 166 160, 166 172, 160 182" />
				<path d="M170 144 C 178 158, 178 176, 170 190" />
			</g>
			<text
				x="100"
				y="44"
				text-anchor="middle"
				fill="oklch(0.22 0.02 60)"
				font-family={SERIF}
				font-size="11"
				letter-spacing="2.5"
			>
				THE BELLFOUNDER’S
			</text>
			<text
				x="100"
				y="64"
				text-anchor="middle"
				fill="oklch(0.22 0.02 60)"
				font-family={SERIF}
				font-size="20"
				font-style="italic"
			>
				Apprentice
			</text>
			<text
				x="100"
				y="262"
				text-anchor="middle"
				fill="oklch(0.22 0.02 60)"
				font-family={SERIF}
				font-size="9"
				letter-spacing="3"
			>
				A STORY · HESPER VANE
			</text>
		</g>
	);
}

/** Inventory of a Lighthouse: a pale sky, a banded tower and the title typed like a ledger. */
function LighthouseArt() {
	return () => {
		let bands = [0, 1, 2, 3, 4, 5];
		return (
			<g>
				<rect width="200" height="300" fill="oklch(0.9 0.025 230)" />
				<path d="M0 236 L200 236 L200 300 L0 300 Z" fill="oklch(0.42 0.05 235)" />
				{bands.map((band) => (
					<path
						d={`M${86 - band * 2} ${120 + band * 19} L${114 + band * 2} ${120 + band * 19} L${116 + band * 2} ${139 + band * 19} L${84 - band * 2} ${139 + band * 19} Z`}
						fill={band % 2 === 0 ? "oklch(0.55 0.17 28)" : "oklch(0.97 0.01 85)"}
					/>
				))}
				<rect x="88" y="104" width="24" height="16" fill="oklch(0.3 0.03 240)" />
				<path d="M84 104 L100 90 L116 104 Z" fill="oklch(0.3 0.03 240)" />
				<text
					x="24"
					y="42"
					fill="oklch(0.28 0.04 240)"
					font-family="ui-monospace, 'Courier New', monospace"
					font-size="10.5"
					letter-spacing="1"
				>
					INVENTORY OF
				</text>
				<text
					x="24"
					y="58"
					fill="oklch(0.28 0.04 240)"
					font-family="ui-monospace, 'Courier New', monospace"
					font-size="10.5"
					letter-spacing="1"
				>
					A LIGHTHOUSE,
				</text>
				<text
					x="24"
					y="74"
					fill="oklch(0.55 0.17 28)"
					font-family={SERIF}
					font-size="11"
					font-style="italic"
				>
					taken after the keeper left
				</text>
				<text
					x="100"
					y="272"
					text-anchor="middle"
					fill="oklch(0.95 0.01 85)"
					font-family={SERIF}
					font-size="9"
					letter-spacing="3"
				>
					HESPER VANE
				</text>
			</g>
		);
	};
}

namespace Spine {
	export interface Props {
		book: Book;
		href?: string;
	}
}

/**
 * A book standing on a shelf: its height follows the year (older books taller, as cloth
 * editions were), its width follows the page count, and the title runs up the spine.
 */
export function Spine(handle: Handle<Spine.Props>) {
	return () => {
		let { book, href } = handle.props;
		let lightness = Number(/oklch\(([\d.]+)/.exec(book.cloth)?.[1] ?? "0.5");
		let ink = lightness > 0.66 ? "oklch(0.22 0.02 60)" : "oklch(0.96 0.012 85)";
		let width = `${Math.round(30 + book.pages / 14)}px`;
		let height = `${200 - (book.year - 2017) * 5 + (book.pages % 17)}px`;
		let face = (
			<span
				mix={[
					raw({
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						writingMode: "vertical-rl",
						inlineSize: height,
						blockSize: width,
						boxSizing: "border-box",
						paddingBlock: "0.25rem",
						paddingInline: "0.875rem 0.625rem",
						backgroundColor: book.cloth,
						backgroundImage:
							"linear-gradient(90deg, oklch(1 0 0 / 0.08), transparent 22%, transparent 78%, oklch(0 0 0 / 0.16))",
						color: ink,
						borderRadius: "2px 2px 1px 1px",
						boxShadow: "inset 0 0 0 1px oklch(0 0 0 / 0.08)",
						fontSize: "0.8125rem",
						lineHeight: "1.1",
						whiteSpace: "nowrap",
						overflow: "hidden",
					}),
				]}
			>
				<span mix={[raw({ overflow: "hidden", textOverflow: "ellipsis" })]}>{book.title}</span>
				<span
					mix={[
						raw({
							fontSize: "0.625rem",
							letterSpacing: "0.12em",
							textTransform: "uppercase",
							opacity: "0.8",
							marginBlockStart: "0.75rem",
						}),
					]}
				>
					{book.author.split(" ").at(-1)}
				</span>
			</span>
		);
		if (href === undefined) return face;
		return (
			<a
				href={href}
				aria-label={`${book.title} by ${book.author}`}
				mix={[
					raw({
						display: "block",
						color: "inherit",
						textDecoration: "none",
						transition: "translate 160ms ease-out",
					}),
					raw({
						"&:hover": { translate: "0 -6px" },
						"&:focus-visible": {
							outline: "2px solid var(--hv-accent)",
							outlineOffset: "3px",
							translate: "0 -6px",
						},
						"@media (prefers-reduced-motion: reduce)": { transition: "none" },
					}),
				]}
			>
				{face}
			</a>
		);
	};
}

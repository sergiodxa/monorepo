/**
 * Every picture in the cabinet, drawn in code: half-frame photographs as seeded scenes with
 * grain, record sleeves, film posters, game boxes, keys drawn to scale and Noor's portrait.
 * A seed always draws the same picture, so a page never changes between visits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import type { Film } from "./data/films";
import type { Game } from "./data/games";
import type { OrphanKey } from "./data/keys";
import type { Frame } from "./data/photographs";
import type { Disc } from "./data/records";

import { MATERIALS } from "./data/keys";

/**
 * A small deterministic random source, so a seed always draws the same picture.
 *
 * @param seed Any integer.
 * @returns A function giving the next number in [0, 1).
 */
export function seeded(seed: number): () => number {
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
function r(value: number): number {
	return Math.round(value * 10) / 10;
}

/** A number between two bounds from a random source. */
function between(random: () => number, min: number, max: number): number {
	return min + random() * (max - min);
}

namespace Grain {
	export interface Props {
		id: string;
	}
}

/**
 * Film grain and a soft vignette laid over a drawn photograph, so flat shapes read as a print
 * rather than an illustration. The id keeps each picture's filter its own.
 */
function Grain(handle: Handle<Grain.Props>) {
	return () => {
		let { id } = handle.props;
		return (
			<>
				<defs>
					<filter id={`${id}-grain`} x="0" y="0" width="100%" height="100%">
						<feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="3" />
						<feColorMatrix type="saturate" values="0" />
						<feComponentTransfer>
							<feFuncA type="table" tableValues="0 0.22" />
						</feComponentTransfer>
					</filter>
					<radialGradient id={`${id}-vignette`} cx="50%" cy="50%" r="72%">
						<stop offset="60%" stop-color="#000" stop-opacity="0" />
						<stop offset="100%" stop-color="#000" stop-opacity="0.38" />
					</radialGradient>
				</defs>
				<rect width="100" height="100" filter={`url(#${id}-grain)`} />
				<rect width="100" height="100" fill={`url(#${id}-vignette)`} />
			</>
		);
	};
}

/** The shapes of one photograph's scene inside a 100×100 box, cropped by the frame. */
function sceneShapes(frame: Frame, palette: readonly [string, string, string, string]): RemixNode {
	let random = seeded(frame.seed);
	let pick = (min: number, max: number) => between(random, min, max);
	let [sky, ground, subject, ink] = palette;
	switch (frame.scene) {
		case "harbour": {
			let horizon = pick(52, 62);
			return (
				<>
					<rect width="100" height={horizon} fill={sky} />
					<circle
						cx={r(pick(15, 85))}
						cy={r(horizon - pick(14, 26))}
						r={r(pick(5, 9))}
						fill={subject}
						opacity="0.85"
					/>
					<rect y={horizon} width="100" height={100 - horizon} fill={ground} />
					{[0, 1, 2].map((index) => {
						let x = 12 + index * 30 + pick(-6, 6);
						let mast = pick(14, 24);
						let hull = pick(10, 16);
						return (
							<g>
								<path
									d={`M${r(x - hull)} ${r(horizon - 1)} H${r(x + hull)} L${r(x + hull - 3)} ${r(horizon + 3)} H${r(x - hull + 3)}Z`}
									fill={ink}
								/>
								<rect x={r(x - 3)} y={r(horizon - 5)} width="7" height="4" fill={ink} />
								<path
									d={`M${r(x)} ${r(horizon - 5)} V${r(horizon - mast)}`}
									stroke={ink}
									stroke-width="0.7"
								/>
								<path
									d={`M${r(x - hull + 2)} ${r(horizon + 5)} H${r(x + hull - 2)}`}
									stroke={ink}
									stroke-width="1.2"
									opacity="0.35"
								/>
							</g>
						);
					})}
					{[0, 1, 2, 3, 4, 5].map((index) => (
						<path
							d={`M${r(pick(0, 60))} ${r(horizon + 10 + index * 6)} h${r(pick(10, 40))}`}
							stroke={sky}
							stroke-width="0.8"
							opacity="0.5"
						/>
					))}
				</>
			);
		}
		case "cranes": {
			let groundY = pick(70, 80);
			return (
				<>
					<rect width="100" height="100" fill={sky} />
					<rect y={groundY} width="100" height={100 - groundY} fill={ground} />
					{[0, 1].map((index) => {
						let x = 20 + index * 45 + pick(-8, 8);
						let top = pick(18, 32);
						return (
							<g stroke={index === 0 ? subject : ink} stroke-width="1.6" fill="none">
								<path
									d={`M${r(x - 8)} ${r(groundY)} L${r(x - 6)} ${r(top + 10)} M${r(x + 8)} ${r(groundY)} L${r(x + 6)} ${r(top + 10)}`}
								/>
								<path
									d={`M${r(x - 6)} ${r(top + 10)} H${r(x + 6)} M${r(x - 7)} ${r(groundY - 18)} H${r(x + 7)}`}
								/>
								<path
									d={`M${r(x - 22)} ${r(top + 6)} L${r(x + 28)} ${r(top)} M${r(x)} ${r(top + 10)} L${r(x + 2)} ${r(top - 6)}`}
								/>
								<path d={`M${r(x + 18)} ${r(top + 1)} V${r(top + 26)}`} stroke-width="0.6" />
							</g>
						);
					})}
					{Array.from({ length: 9 }, (_, index) => (
						<rect
							x={r(index * 11 + pick(-1, 1))}
							y={r(groundY - pick(4, 12))}
							width="10"
							height="12"
							fill={index % 3 === 0 ? subject : ink}
							opacity={index % 3 === 0 ? "0.9" : "0.75"}
						/>
					))}
				</>
			);
		}
		case "peaks": {
			return (
				<>
					<rect width="100" height="100" fill={sky} />
					{[0, 1, 2].map((index) => {
						let base = 55 + index * 14;
						let points = Array.from(
							{ length: 6 },
							(_, step) => `L${r(step * 20)} ${r(base - pick(8, 30) + index * 4)}`,
						).join(" ");
						return (
							<path
								d={`M0 100 ${points} L100 ${r(base - pick(4, 20))} V100Z`}
								fill={index === 2 ? ink : ground}
								opacity={String(0.45 + index * 0.25)}
							/>
						);
					})}
					<rect y={r(pick(38, 48))} width="100" height="10" fill={subject} opacity="0.35" />
				</>
			);
		}
		case "fog": {
			let post = pick(25, 75);
			return (
				<>
					<rect width="100" height="100" fill={sky} />
					{[0, 1, 2, 3].map((index) => (
						<rect
							y={r(30 + index * 16 + pick(-3, 3))}
							width="100"
							height="16"
							fill={ground}
							opacity={String(0.12 + index * 0.12)}
						/>
					))}
					<path
						d={`M0 ${r(pick(40, 48))} Q50 ${r(pick(30, 38))} 100 ${r(pick(40, 48))}`}
						stroke={ink}
						stroke-width="1.2"
						fill="none"
						opacity="0.35"
					/>
					<rect x={r(post)} y="50" width="3" height="50" fill={ink} opacity="0.8" />
					<path d={`M${r(post - 3)} 50 q4.5 -7 9 0`} fill={ink} opacity="0.9" />
					<rect width="100" height="100" fill={subject} opacity="0.12" />
				</>
			);
		}
		case "city": {
			return (
				<>
					<rect width="100" height="100" fill={sky} />
					{Array.from({ length: 7 }, (_, index) => {
						let x = index * 15 - pick(0, 4);
						let top = pick(18, 58);
						let width = pick(11, 17);
						return (
							<g>
								<rect
									x={r(x)}
									y={r(top)}
									width={r(width)}
									height={r(100 - top)}
									fill={index % 2 === 0 ? ground : ink}
								/>
								{Array.from({ length: 10 }, () => (
									<rect
										x={r(x + 2 + Math.floor(pick(0, 3)) * (width / 3.4))}
										y={r(top + 4 + Math.floor(pick(0, 8)) * 5)}
										width="2"
										height="2.4"
										fill={subject}
										opacity={r(pick(0.5, 1))}
									/>
								))}
							</g>
						);
					})}
					<rect y="92" width="100" height="8" fill={ink} />
					<circle cx={r(pick(10, 90))} cy="88" r="2.5" fill={subject} />
				</>
			);
		}
		case "bloom": {
			let cx = pick(38, 62);
			let cy = pick(38, 62);
			let spokes = Math.round(pick(28, 44));
			return (
				<>
					<rect width="100" height="100" fill={ground} />
					{Array.from({ length: 6 }, () => (
						<circle
							cx={r(pick(0, 100))}
							cy={r(pick(0, 100))}
							r={r(pick(6, 16))}
							fill={sky}
							opacity="0.35"
						/>
					))}
					<path
						d={`M${r(cx)} ${r(cy)} Q${r(cx + pick(-10, 10))} 80 ${r(cx + pick(-6, 6))} 100`}
						stroke={ink}
						stroke-width="1.4"
						fill="none"
					/>
					{Array.from({ length: spokes }, (_, index) => {
						let angle = (index / spokes) * Math.PI * 2 + pick(-0.05, 0.05);
						let length = pick(18, 28);
						let x = cx + Math.cos(angle) * length;
						let y = cy + Math.sin(angle) * length;
						return (
							<g>
								<path
									d={`M${r(cx)} ${r(cy)} L${r(x)} ${r(y)}`}
									stroke={sky}
									stroke-width="0.4"
									opacity="0.9"
								/>
								<circle cx={r(x)} cy={r(y)} r={r(pick(0.8, 1.8))} fill={sky} />
							</g>
						);
					})}
					<circle cx={r(cx)} cy={r(cy)} r="4" fill={subject} />
				</>
			);
		}
	}
}

namespace Photo {
	export interface Props {
		frame: Frame;
		palette: readonly [string, string, string, string];
		/** What the picture shows, read in place of the drawing. */
		label: string;
	}
}

/**
 * One half-frame photograph, filling its box and cropping the scene to the box's shape, so
 * the same frame works as a portrait print, a landscape print or a contact-sheet cell.
 */
export function Photo(handle: Handle<Photo.Props>) {
	return () => {
		let { frame, label, palette } = handle.props;
		return (
			<svg
				viewBox="0 0 100 100"
				preserveAspectRatio="xMidYMid slice"
				role="img"
				aria-label={label}
				width="100%"
				height="100%"
				style="display:block"
			>
				{sceneShapes(frame, palette)}
				<Grain id={`curio-photo-${frame.seed}`} />
			</svg>
		);
	};
}

/** The pattern printed on a sleeve, inside a 100×100 square. */
function sleevePattern(disc: Disc): RemixNode {
	let random = seeded(disc.seed);
	let pick = (min: number, max: number) => between(random, min, max);
	let [paper, ink, accent] = disc.colors;
	switch (disc.sleeve) {
		case "rings":
			return (
				<>
					{[38, 30, 22, 14].map((radius, index) => (
						<circle
							cx="58"
							cy="44"
							r={radius}
							fill="none"
							stroke={ink}
							stroke-width={String(2.4 - index * 0.4)}
						/>
					))}
					<circle cx="58" cy="44" r="7" fill={accent} />
					<rect x="8" y="80" width="40" height="3" fill={ink} />
				</>
			);
		case "stripes": {
			let x = 0;
			let stripes: RemixNode[] = [];
			while (x < 100) {
				let width = pick(2, 9);
				stripes.push(
					<rect
						x={r(x)}
						width={r(width)}
						height="100"
						fill={stripes.length % 3 === 1 ? accent : ink}
						opacity={stripes.length % 2 === 0 ? "0.9" : "0"}
					/>,
				);
				x += width + pick(1, 5);
			}
			return <>{stripes}</>;
		}
		case "grid":
			return (
				<>
					{Array.from({ length: 16 }, (_, index) => {
						let x = (index % 4) * 25;
						let y = Math.floor(index / 4) * 25;
						let shape = Math.floor(pick(0, 4));
						let fill = index % 5 === 0 ? accent : ink;
						if (shape === 0) return <circle cx={x + 12.5} cy={y + 12.5} r="10" fill={fill} />;
						if (shape === 1) return <rect x={x + 3} y={y + 3} width="19" height="19" fill={fill} />;
						if (shape === 2)
							return (
								<path
									d={`M${x + 3} ${y + 22} L${x + 12.5} ${y + 3} L${x + 22} ${y + 22}Z`}
									fill={fill}
								/>
							);
						return null;
					})}
				</>
			);
		case "sun":
			return (
				<>
					<circle cx="50" cy="62" r="30" fill={accent} />
					<rect y="62" width="100" height="38" fill={paper} />
					{[66, 72, 78, 84, 90, 96].map((y, index) => (
						<rect x="0" y={y} width="100" height={String(1 + index * 0.5)} fill={ink} />
					))}
				</>
			);
		case "wave":
			return (
				<>
					{Array.from({ length: 12 }, (_, index) => {
						let y = 18 + index * 6;
						let amp = 2 + index * 0.6;
						return (
							<path
								d={`M0 ${y} Q12.5 ${r(y - amp)} 25 ${y} T50 ${y} T75 ${y} T100 ${y}`}
								fill="none"
								stroke={index === 5 ? accent : ink}
								stroke-width={index === 5 ? "2.2" : "0.9"}
							/>
						);
					})}
				</>
			);
		case "dots":
			return (
				<>
					{Array.from({ length: 100 }, (_, index) => {
						let x = (index % 10) * 10 + 5;
						let y = Math.floor(index / 10) * 10 + 5;
						let distance = Math.hypot(x - 35, y - 65) / 70;
						return (
							<circle
								cx={x}
								cy={y}
								r={r(Math.max(0.4, 4.2 * (1 - distance)))}
								fill={index % 17 === 0 ? accent : ink}
							/>
						);
					})}
				</>
			);
	}
}

namespace Sleeve {
	export interface Props {
		disc: Disc;
		/** Prints the title and artist on the sleeve; spines and thumbnails leave it off. */
		lettering?: boolean;
	}
}

/** The most letters of a title one line of a sleeve holds before the edge cuts it. */
const SLEEVE_LINE = 21;

/** Breaks a sleeve's title at its words into lines that stay inside the sleeve. */
function sleeveLines(title: string): string[] {
	let lines: string[] = [];
	for (let word of title.toUpperCase().split(" ")) {
		let last = lines.at(-1);
		if (last !== undefined && last.length + word.length < SLEEVE_LINE) {
			lines[lines.length - 1] = `${last} ${word}`;
		} else {
			lines.push(word);
		}
	}
	return lines;
}

/** A record's sleeve: its printed pattern and, at size, its lettering. */
export function Sleeve(handle: Handle<Sleeve.Props>) {
	return () => {
		let { disc, lettering } = handle.props;
		let [paper, ink] = disc.colors;
		let lines = sleeveLines(disc.title);
		let drop = (lines.length - 1) * 6;
		let plate = Math.max(60, Math.max(...lines.map((line) => line.length)) * 3.6 + 4);
		return (
			<svg
				viewBox="0 0 100 100"
				role="img"
				aria-label={`Sleeve of ${disc.title} by ${disc.artist}`}
				width="100%"
				height="100%"
				style="display:block"
			>
				<rect width="100" height="100" fill={paper} />
				{sleevePattern(disc)}
				{lettering ? (
					<g font-family="'Helvetica Neue', Arial, sans-serif" fill={ink}>
						<rect x="5" y="5" width={r(plate)} height={15 + drop} fill={paper} />
						{lines.map((line, index) => (
							<text x="7" y={12 + index * 6} font-size="5.4" font-weight="800">
								{line}
							</text>
						))}
						<text x="7" y={18 + drop} font-size="3.6">
							{disc.artist}
						</text>
					</g>
				) : null}
			</svg>
		);
	};
}

namespace Vinyl {
	export interface Props {
		disc: Disc;
	}
}

/** The record itself: grooves, a printed label in the sleeve's accent and a spindle hole. */
export function Vinyl(handle: Handle<Vinyl.Props>) {
	return () => {
		let { disc } = handle.props;
		let [paper, ink, accent] = disc.colors;
		return (
			<svg
				viewBox="0 0 100 100"
				aria-hidden="true"
				width="100%"
				height="100%"
				style="display:block"
			>
				<circle cx="50" cy="50" r="49" fill="#141414" stroke="#5a5a5a" stroke-width="0.8" />
				{[44, 40, 36, 32, 28, 24].map((radius) => (
					<circle cx="50" cy="50" r={radius} fill="none" stroke="#2c2c2c" stroke-width="0.6" />
				))}
				<path
					d="M20 22 A40 40 0 0 1 50 10"
					stroke="#ffffff"
					stroke-opacity="0.18"
					stroke-width="3"
					fill="none"
				/>
				<circle cx="50" cy="50" r="16" fill={accent} />
				<circle cx="50" cy="50" r="16" fill="none" stroke={paper} stroke-width="0.5" />
				<text
					x="50"
					y="45"
					font-size="3.6"
					text-anchor="middle"
					fill={ink}
					font-family="'Helvetica Neue', Arial, sans-serif"
					font-weight="700"
				>
					{disc.label.toUpperCase()}
				</text>
				<circle cx="50" cy="50" r="1.8" fill="#141414" />
			</svg>
		);
	};
}

/** The artwork of a poster, inside a 100×150 sheet. */
function posterArt(film: Film): RemixNode {
	let [ground, ink, accent] = film.colors;
	let random = seeded(film.year + film.minutes);
	let pick = (min: number, max: number) => between(random, min, max);
	switch (film.poster) {
		case "horizon":
			return (
				<>
					<rect y="78" width="100" height="72" fill={ink} opacity="0.85" />
					<path d="M18 76 h34 l-4 6 h-26z" fill={accent} />
					<rect x="30" y="62" width="10" height="14" fill={accent} />
					{[90, 100, 112, 126].map((y) => (
						<path
							d={`M${r(pick(4, 30))} ${y} h${r(pick(30, 60))}`}
							stroke={ground}
							stroke-width="0.8"
							opacity="0.6"
						/>
					))}
				</>
			);
		case "window":
			return (
				<>
					{Array.from({ length: 12 }, (_, index) => (
						<rect
							x={12 + (index % 3) * 27}
							y={20 + Math.floor(index / 3) * 24}
							width="22"
							height="18"
							fill={index === 7 ? accent : ink}
							opacity={index === 7 ? "1" : "0.85"}
						/>
					))}
				</>
			);
		case "spiral": {
			let d = Array.from({ length: 120 }, (_, index) => {
				let angle = index * 0.28;
				let radius = 2 + index * 0.33;
				return `${index === 0 ? "M" : "L"}${r(50 + Math.cos(angle) * radius)} ${r(62 + Math.sin(angle) * radius)}`;
			}).join(" ");
			return (
				<>
					<path d={d} fill="none" stroke={ink} stroke-width="1.4" />
					<circle cx="50" cy="62" r="3" fill={accent} />
				</>
			);
		}
		case "split":
			return (
				<>
					<rect width="50" height="150" fill={ink} />
					<path d="M50 20 V120" stroke={accent} stroke-width="1.5" stroke-dasharray="3 3" />
					{Array.from({ length: 30 }, (_, index) => (
						<rect
							x={r(pick(52, 96))}
							y={20 + index * 3.3}
							width={r(pick(1, 10))}
							height="1.2"
							fill={accent}
							opacity="0.8"
						/>
					))}
				</>
			);
		case "stars":
			return (
				<>
					{Array.from({ length: 40 }, () => (
						<circle cx={r(pick(4, 96))} cy={r(pick(10, 110))} r={r(pick(0.4, 1.4))} fill={ink} />
					))}
					<circle cx="66" cy="42" r="17" fill={accent} />
					<circle cx="73" cy="38" r="15" fill={ground} />
				</>
			);
		case "column":
			return (
				<>
					{Array.from({ length: 13 }, (_, index) => (
						<rect
							x={10 + index * 6.4}
							y="24"
							width={index % 2 === 0 ? "5.6" : "3.4"}
							height={index % 2 === 0 ? "84" : "54"}
							fill={index % 2 === 0 ? ground : ink}
							stroke={ink}
							stroke-width="0.5"
						/>
					))}
					<rect x="10" y="108" width="80" height="4" fill={accent} />
				</>
			);
	}
}

namespace Poster {
	export interface Props {
		film: Film;
	}
}

/** A film's poster, its art above the title set in the poster's own ink. */
export function Poster(handle: Handle<Poster.Props>) {
	return () => {
		let { film } = handle.props;
		let [ground, ink] = film.colors;
		let textInk = film.poster === "split" || film.poster === "stars" ? ground : ink;
		let titleFill = film.poster === "stars" ? "#f7ecd0" : textInk;
		return (
			<svg
				viewBox="0 0 100 150"
				role="img"
				aria-label={`Poster for ${film.title}`}
				width="100%"
				height="100%"
				style="display:block"
			>
				<rect width="100" height="150" fill={film.poster === "stars" ? ink : ground} />
				{film.poster === "stars" ? (
					<g fill={ground}>{posterArt({ ...film, colors: [ink, ground, film.colors[2]] })}</g>
				) : (
					posterArt(film)
				)}
				<g font-family="'Helvetica Neue', Arial, sans-serif" fill={titleFill}>
					<text x="8" y="134" font-size="7.4" font-weight="800" letter-spacing="-0.3">
						{film.title.length > 22 ? `${film.title.slice(0, 20)}…` : film.title}
					</text>
					<text x="8" y="142" font-size="3.6" letter-spacing="0.6">
						{`${film.director.toUpperCase()} · ${film.year}`}
					</text>
				</g>
			</svg>
		);
	};
}

/**
 * Breaks a title into lines of at most `width` characters at word boundaries, since SVG text
 * never wraps on its own; a single longer word keeps its own line.
 */
function wrapWords(title: string, width: number): string[] {
	let lines: string[] = [];
	for (let word of title.split(" ")) {
		let last = lines.at(-1);
		if (last !== undefined && last.length + word.length + 1 <= width)
			lines[lines.length - 1] = `${last} ${word}`;
		else lines.push(word);
	}
	return lines.slice(0, 3);
}

namespace BoxArt {
	export interface Props {
		game: Game;
	}
}

/** A game's box front: the platform band, a seeded emblem and the title. */
export function BoxArt(handle: Handle<BoxArt.Props>) {
	return () => {
		let { game } = handle.props;
		let [ground, ink, light] = game.colors;
		let random = seeded(game.seed);
		let pick = (min: number, max: number) => between(random, min, max);
		let motif = game.seed % 3;
		return (
			<svg
				viewBox="0 0 90 120"
				role="img"
				aria-label={`Box of ${game.title}`}
				width="100%"
				height="100%"
				style="display:block"
			>
				<rect width="90" height="120" fill={ground} />
				<rect width="90" height="12" fill={ink} />
				<text
					x="5"
					y="8.4"
					font-size="5"
					fill={ground}
					font-family="'Helvetica Neue', Arial, sans-serif"
					font-weight="700"
					letter-spacing="0.6"
				>
					{game.platform.toUpperCase()}
				</text>
				{motif === 0 ? (
					<g>
						<circle cx="45" cy="52" r="24" fill={light} />
						{[0, 1, 2, 3, 4].map((index) => (
							<rect
								x="12"
								y={60 + index * 5}
								width="66"
								height="2.2"
								fill={ink}
								opacity={String(0.9 - index * 0.15)}
							/>
						))}
					</g>
				) : null}
				{motif === 1 ? (
					<g>
						{[30, 22, 14, 6].map((size, index) => (
							<rect
								x={45 - size}
								y={52 - size}
								width={size * 2}
								height={size * 2}
								fill={index % 2 === 0 ? light : ground}
								stroke={ink}
								stroke-width="1.2"
								transform={`rotate(${r(pick(-6, 6))} 45 52)`}
							/>
						))}
					</g>
				) : null}
				{motif === 2 ? (
					<g>
						<path d="M45 22 L74 52 L45 82 L16 52Z" fill={light} />
						<path d="M45 34 L62 52 L45 70 L28 52Z" fill={ink} />
						<circle cx="45" cy="52" r="5" fill={ground} />
					</g>
				) : null}
				<rect y="88" width="90" height="32" fill={ink} />
				<text
					font-size="7.4"
					font-weight="800"
					fill={ground}
					font-family="'Helvetica Neue', Arial, sans-serif"
					letter-spacing="-0.2"
				>
					{wrapWords(game.title, 18).map((line, index) => (
						<tspan x="5" y={98 + index * 8}>
							{line}
						</tspan>
					))}
				</text>
			</svg>
		);
	};
}

namespace KeyArt {
	export interface Props {
		item: OrphanKey;
	}
}

/** The bow of a key, centred on (cx, 40). */
function bowShape(item: OrphanKey, cx: number, tone: string, shade: string): RemixNode {
	let hole = (
		<circle cx={cx} cy="40" r="5" fill="var(--curio-paper, #fff)" stroke={shade} stroke-width="1" />
	);
	switch (item.bow) {
		case "ring":
			return (
				<>
					<circle cx={cx} cy="40" r="15" fill={tone} stroke={shade} stroke-width="1.4" />
					<circle
						cx={cx}
						cy="40"
						r="9"
						fill="var(--curio-paper, #fff)"
						stroke={shade}
						stroke-width="1"
					/>
				</>
			);
		case "trefoil":
			return (
				<>
					{[
						[cx - 9, 40],
						[cx + 2, 30],
						[cx + 2, 50],
					].map(([x, y]) => (
						<circle cx={x} cy={y} r="9" fill={tone} stroke={shade} stroke-width="1.2" />
					))}
					<circle cx={cx - 1} cy="40" r="7" fill={tone} />
					<circle
						cx={cx - 1}
						cy="40"
						r="3"
						fill="var(--curio-paper, #fff)"
						stroke={shade}
						stroke-width="0.8"
					/>
				</>
			);
		case "oval":
			return (
				<>
					<ellipse cx={cx} cy="40" rx="16" ry="13" fill={tone} stroke={shade} stroke-width="1.4" />
					{hole}
				</>
			);
		case "square":
			return (
				<>
					<rect
						x={cx - 15}
						y="26"
						width="30"
						height="28"
						rx="6"
						fill={tone}
						stroke={shade}
						stroke-width="1.4"
					/>
					{hole}
				</>
			);
		case "heart":
			return (
				<>
					<path
						d={`M${cx + 12} 40 C${cx + 12} 24 ${cx - 6} 22 ${cx - 6} 32 C${cx - 18} 22 ${cx - 18} 40 ${cx - 14} 44 L${cx + 12} 40 Z M${cx + 12} 40 C${cx + 12} 56 ${cx - 6} 58 ${cx - 6} 48 C${cx - 18} 58 ${cx - 18} 40 ${cx - 14} 36 Z`}
						fill={tone}
						stroke={shade}
						stroke-width="1.2"
					/>
					<circle
						cx={cx - 4}
						cy="40"
						r="3.4"
						fill="var(--curio-paper, #fff)"
						stroke={shade}
						stroke-width="0.8"
					/>
				</>
			);
	}
}

/**
 * A key drawn side-on, bow at the left and bit at the right: a hollow barrel with a notched
 * bit for an old key, a toothed blade for a modern one, two units to the millimetre.
 */
export function KeyArt(handle: Handle<KeyArt.Props>) {
	return () => {
		let { item } = handle.props;
		let { shade, tone } = MATERIALS[item.material];
		let length = item.length * 2;
		let bowX = 18;
		let tip = bowX + length - 4;
		let width = tip + 10;
		let bit = item.barrel ? (
			<g>
				<rect
					x={bowX + 14}
					y="37"
					width={tip - bowX - 14}
					height="6"
					rx="3"
					fill={tone}
					stroke={shade}
					stroke-width="1.2"
				/>
				<path
					d={`M${tip - 26} 43 V${43 + 18} ${item.bits.map((depth, index) => `H${r(tip - 26 + ((index + 1) * 22) / (item.bits.length + 1))} V${r(43 + 18 - depth * 9)} h2 V${43 + 18}`).join(" ")} H${tip - 4} V43 Z`}
					fill={tone}
					stroke={shade}
					stroke-width="1.2"
				/>
			</g>
		) : (
			<path
				d={`M${bowX + 14} 33 H${tip} L${tip + 4} 38 L${tip} 47 ${item.bits
					.map((depth, index) => {
						let span = (tip - bowX - 30) / item.bits.length;
						let x = tip - index * span;
						return `L${r(x - span / 2)} ${r(47 + depth * 7)} L${r(x - span)} 47`;
					})
					.join(" ")} H${bowX + 14} Z`}
				fill={tone}
				stroke={shade}
				stroke-width="1.2"
			/>
		);
		return (
			<svg
				viewBox={`0 0 ${width} 80`}
				role="img"
				aria-label={`Drawing of ${item.name}, ${item.length} millimetres long`}
				width="100%"
				style="display:block;overflow:visible"
			>
				{bit}
				{bowShape(item, bowX, tone, shade)}
				<path
					d={`M${bowX + 16} 35 H${Math.min(tip - 6, bowX + 60)}`}
					stroke="#fff"
					stroke-opacity="0.35"
					stroke-width="1.2"
				/>
			</svg>
		);
	};
}

/** Noor, drawn as a cut-paper collage: a fringe, round glasses and a tuning fork. */
export function Portrait() {
	return () => (
		<svg
			viewBox="0 0 120 150"
			role="img"
			aria-label="Collage portrait of Noor with a dark fringe, round glasses and a tuning fork"
			width="100%"
			height="100%"
			style="display:block"
		>
			<rect width="120" height="150" fill="var(--curio-journeys)" />
			<circle cx="92" cy="30" r="20" fill="var(--curio-records)" />
			<path
				d="M20 150 C22 112 40 100 60 100 C80 100 98 112 100 150Z"
				fill="var(--curio-photographs)"
			/>
			<rect x="52" y="86" width="16" height="18" fill="#c98c6a" />
			<ellipse cx="60" cy="66" rx="25" ry="29" fill="#d9a07c" />
			<path
				d="M33 62 C30 34 48 26 62 28 C80 28 90 42 86 64 C80 50 70 44 58 46 C48 46 40 52 33 62Z"
				fill="#231f1c"
			/>
			<circle cx="50" cy="68" r="7" fill="none" stroke="#231f1c" stroke-width="2" />
			<circle cx="70" cy="68" r="7" fill="none" stroke="#231f1c" stroke-width="2" />
			<path d="M57 68 H63" stroke="#231f1c" stroke-width="2" />
			<path
				d="M53 83 Q60 88 67 83"
				stroke="#7a3b2e"
				stroke-width="2"
				fill="none"
				stroke-linecap="round"
			/>
			<g transform="rotate(-18 96 110)">
				<path
					d="M90 82 V108 M102 82 V108 M90 108 Q96 116 102 108 M96 114 V140"
					stroke="#e8e4da"
					stroke-width="3.4"
					fill="none"
					stroke-linecap="round"
				/>
			</g>
			<rect
				x="6"
				y="8"
				width="34"
				height="9"
				fill="#f3e7b3"
				opacity="0.8"
				transform="rotate(-8 23 12)"
			/>
		</svg>
	);
}

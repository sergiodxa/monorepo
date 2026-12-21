/**
 * The cast a manuscript's markers name, made ready to store: a display name, a pair of text
 * colors no other character shares and, for the main correspondents, a handwriting. The most
 * present characters get the most distinct colors, since readers meet them most.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Color } from "@sdxc/color";

import type { ManuscriptChapter } from "~/app/services/stories/manuscript";

/** One character, ready to store. */
export interface CastMember {
	slug: string;
	name: string;
	colorLight: string;
	colorDark: string;
	hand: string | null;
	/** How many blocks the character speaks or writes, which orders the cast. */
	blocks: number;
}

/**
 * The handwriting each main correspondent's letters and notes are set in, chosen to stay
 * readable over a long letter; anyone else writes on paper in the book's face.
 */
export const HANDS: Readonly<Record<string, string>> = {
	narcissa: "dancing-script",
	harry: "caveat",
	dracaena: "merienda",
	lucius: "im-fell",
};

/**
 * The hue each of the characters who speak most sits at, chosen apart by eye; everyone else
 * takes the hues left furthest from them.
 */
const HUES: Readonly<Record<string, number>> = {
	dracaena: 150,
	harry: 22,
	pansy: 345,
	narcissa: 318,
	lucius: 265,
	blaise: 292,
	theo: 240,
	millicent: 120,
	daphne: 60,
};

/** The page each scheme sets speech on, which every color must stand out from. */
const PAGE = { light: Color.oklch(0.96, 0.003, 90), dark: Color.oklch(0.2, 0.004, 130) };

/** The contrast speech keeps against its page: above the 4.5:1 body text needs, in both schemes. */
const MIN_CONTRAST = { light: 4.6, dark: 7 };

/** The least chroma a generated character's light color may have, below which hues look muddy. */
const MIN_CHROMA = 0.12;

/**
 * The most chroma a hue holds inside sRGB at a lightness, in steps of 0.005.
 *
 * @param lightness OKLCH lightness.
 * @param hue OKLCH hue in degrees.
 * @param cap The most chroma wanted.
 */
function maxChroma(lightness: number, hue: number, cap: number): number {
	let chroma = 0;
	while (chroma < cap && Color.oklch(lightness, chroma + 0.005, hue).inGamut()) chroma += 0.005;
	return chroma;
}

/**
 * A hue's speech color for one scheme: on light pages the lightest tone that keeps its
 * contrast at nearly the most chroma the hue allows, and on dark pages a pastel at 0.80.
 *
 * @param hue OKLCH hue in degrees.
 * @param scheme The page the color is read on.
 * @returns Lightness and chroma.
 */
export function speechTone(hue: number, scheme: "light" | "dark"): [number, number] {
	if (scheme === "dark") return [0.8, maxChroma(0.8, hue, 0.13)];
	let passing: Array<[number, number]> = [];
	for (let step = 132; step >= 76; step--) {
		let lightness = step / 200;
		let chroma = maxChroma(lightness, hue, 0.2);
		let color = Color.oklch(lightness, chroma, hue);
		if (color.contrast(PAGE.light).ratio >= MIN_CONTRAST.light) passing.push([lightness, chroma]);
	}
	let most = Math.max(...passing.map(([, chroma]) => chroma));
	return passing.find(([, chroma]) => chroma >= most * 0.85) ?? [0.47, 0.13];
}

/** A tone as the CSS the page writes, rounded so equal tones print equal. */
function css([lightness, chroma]: [number, number], hue: number): string {
	return `oklch(${lightness.toFixed(3)} ${chroma.toFixed(3)} ${hue})`;
}

/**
 * The light and dark speech colors of a hue.
 *
 * @param hue OKLCH hue in whole degrees.
 */
export function speechColors(hue: number): { light: string; dark: string } {
	return { light: css(speechTone(hue, "light"), hue), dark: css(speechTone(hue, "dark"), hue) };
}

/** Whether a hue keeps enough chroma on light pages to tell apart from the text. */
function vivid(hue: number): boolean {
	return speechTone(hue, "light")[1] >= MIN_CHROMA;
}

/** Names a slug cannot be turned into by capitalizing it. */
const NAMES: Readonly<Record<string, string>> = {
	"mr-nott": "Mr Nott",
	"mrs-parkinson": "Mrs Parkinson",
	mcgonagall: "McGonagall",
};

/**
 * A character's display name from their slug: each hyphenated word capitalized.
 *
 * @param slug The marker's slug, such as `fat-lady`.
 */
export function nameOf(slug: string): string {
	return (
		NAMES[slug] ??
		slug
			.split("-")
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
			.join(" ")
	);
}

/** The whole-degree hues vivid enough for speech, worked out on the first cast and kept. */
let vividHues: Array<number> | null = null;

/** The whole-degree hues vivid enough for speech. */
function VIVID_HUES(): Array<number> {
	vividHues ??= Array.from({ length: 360 }, (_, hue) => hue).filter(vivid);
	return vividHues;
}

/** The distance between two hues around the color wheel, in degrees. */
function hueDistance(a: number, b: number): number {
	let distance = Math.abs(a - b) % 360;
	return Math.min(distance, 360 - distance);
}

/**
 * The vivid whole-degree hue furthest from every hue already taken, so each new character
 * lands in the widest gap left; ties go to the lowest hue, which keeps the cast's colors stable.
 */
function furthestHue(taken: ReadonlyArray<number>): number {
	let best = 0;
	let bestDistance = -1;
	for (let hue of VIVID_HUES()) {
		let distance = Math.min(...taken.map((other) => hueDistance(hue, other)));
		if (distance > bestDistance) {
			best = hue;
			bestDistance = distance;
		}
	}
	return best;
}

/**
 * The speech colors of a cast, most present first: the main characters at their own hues and
 * everyone else at the vivid hue furthest from those taken, so no two share a color.
 *
 * @param slugs The characters' slugs, most present first.
 */
export function castColors(slugs: ReadonlyArray<string>): Array<{ light: string; dark: string }> {
	let taken = slugs.flatMap((slug) => (HUES[slug] === undefined ? [] : [HUES[slug]]));
	return slugs.map((slug) => {
		let hue = HUES[slug];
		if (hue === undefined) {
			hue = furthestHue(taken);
			taken.push(hue);
		}
		return speechColors(hue);
	});
}

/**
 * The cast of a manuscript, most present first, with every color pair unique.
 *
 * @param chapters The manuscript's chapters.
 */
export function castOf(chapters: ReadonlyArray<ManuscriptChapter>): Array<CastMember> {
	let counts = new Map<string, number>();
	for (let chapter of chapters)
		for (let block of chapter.blocks)
			for (let voice of [block.voice, block.together])
				if (voice !== null) counts.set(voice, (counts.get(voice) ?? 0) + 1);

	let ranked = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
	let colors = castColors(ranked.map(([slug]) => slug));
	return ranked.map(([slug, blocks], index) => {
		return {
			slug,
			name: nameOf(slug),
			colorLight: colors[index]!.light,
			colorDark: colors[index]!.dark,
			hand: HANDS[slug] ?? null,
			blocks,
		};
	});
}

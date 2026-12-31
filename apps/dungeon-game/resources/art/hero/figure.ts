/**
 * Puts a character together: a body in a pose, what it wears, the head with its face and its hair, and what hangs from
 * them. What stays the same in every pose is prepared once, so a frame costs a few stamps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Hairstyle, Likeness } from "~/app/services/game/look";

import type { FeetAttire } from "../attire/attire";
import type { Palette } from "../sprite";

import { TALL } from "../attire/attire";
import { BODIES, FEET, HANDS, HEADS } from "../attire/index";
import { beardBelow, faceOf } from "../features";
import { STYLES } from "../hairstyles";

import type { Outfit } from "./palette";
import type { Sides, View } from "./part";

import { HEADBAND } from "./armor/headband";
import { HEAVY_PLATES } from "./armor/heavy";
import { HORNS } from "./armor/horns";
import { LIGHT_PLATES } from "./armor/light";
import { MANTLE } from "./armor/mantle";
import { PAINT } from "./armor/paint";
import { WINGED_PLATES } from "./armor/winged";
import { LETTERS } from "./letters";
import { hasLook, heroPalette, lettersOf, TRIM, wornColors } from "./palette";
import { FIGURE, VIEWS } from "./part";
import { ROLL } from "./poses/roll";

/** The plates of each material that has its own shape. Leather keeps the shape of the clothes. */
const PLATES = {
	iron: LIGHT_PLATES,
	steel: HEAVY_PLATES,
	orichalcum: WINGED_PLATES,
	mantle: MANTLE,
} as const;

/** The first row of the boots, whose edge shines when they are of metal. */
const FEET_FROM = 19;

/** The row of the head of a body curled up, whose legs are under it. */
const CURLED = 6;

/** The colors nothing that is worn covers: skin, hands and boots, so raised hands stay in front of the torso. */
const UNCOVERED: ReadonlySet<string | null> = new Set(["s", "S", "f", "F", "k", "K"]);

/** The colors paint takes on: the plates and the details over the clothes. */
const PAINTED: ReadonlySet<string | null> = new Set(["u", "v", "V", "t", "T"]);

/** The colors of a boot. */
const BOOT: ReadonlySet<string | null> = new Set(["k", "K"]);

/** The colors of a hand. */
const HAND: ReadonlySet<string | null> = new Set(["f", "F"]);

/** What is around a figure: nothing, or its outline. */
const AROUND: ReadonlySet<string | null> = new Set([null, "o"]);

/** The four sides of a pixel. */
const NEAR = [
	[0, 1],
	[1, 0],
	[-1, 0],
	[0, -1],
] as const;

/** What the shadow of a band falls on where a haircut leaves no hair under it: skin, or hair cut to it. */
const BAND_SHADOWS: Readonly<Partial<Record<Hairstyle, string>>> = {
	bald: "S",
	buzz: "S",
	mohawk: "D",
};

/** Works something out once for each part and each way to show it, since parts are the same for every character. */
function remembered<Part extends object, Made>(
	make: (part: Part, way: string) => Made,
): (part: Part, way: string) => Made {
	let known = new WeakMap<Part, Map<string, Made>>();
	return (part, way) => {
		let ways = known.get(part) ?? new Map<string, Made>();
		known.set(part, ways);
		let made = ways.get(way) ?? make(part, way);
		ways.set(way, made);
		return made;
	};
}

/** The parts of a body nothing covers, to stamp over what it wears. */
const uncoveredOf = remembered((body: Bitmap) =>
	body.clone().paint((_x, _y, color) => (UNCOVERED.has(color) ? undefined : null)),
);

/** A drawing from each side. */
type Views = Readonly<Record<View, Bitmap>>;

/** A band whose shadow has the color of what is under it. */
const shadowed = remembered((band: Sides, shadow): Views => {
	let cast = (view: View) =>
		band
			.frame(view)
			.clone()
			.paint((_x, _y, color) => (color === "H" ? shadow : undefined));
	return { down: cast("down"), side: cast("side"), up: cast("up") };
});

/** Draws something worn with the letters its colors have in the drawing of a character. */
function lettered(place: "head" | "body", sides: Sides, shadow: string): Views {
	let letters = lettersOf(place, sides.frame("down"));
	let colors: Palette = { ...LETTERS.default, ...wornColors(place, sides) };
	let write = (view: View): Bitmap => {
		let from = sides.frame(view);
		return new Bitmap({
			width: from.width,
			height: from.height,
			palettes: { default: colors },
		}).paint((x, y) => {
			let color = from.get(x, y);
			if (color === null) return null;
			return color === "H" ? shadow : letters.get(color)!;
		}) as unknown as Bitmap;
	};
	return { down: write("down"), side: write("side"), up: write("up") };
}

/** What a head wears, with its shadow in the color of the hair. */
const crownOf = remembered((sides: Sides, shadow) => lettered("head", sides, shadow));

/** What a body wears. */
const coatOf = remembered((sides: Sides) => lettered("body", sides, "H"));

/** A pixel that changes: where it is, and its color. */
type Change = [x: number, y: number, color: string];

/** Changes some rows of a drawing, all at once, so each change is worked out from the drawing as it was. */
function change(
	drawing: Bitmap,
	from: number,
	colorOf: (x: number, y: number, color: string | null) => string | null,
): void {
	let changes: Change[] = [];
	for (let y = from; y < drawing.height; y++) {
		for (let x = 0; x < drawing.width; x++) {
			let color = colorOf(x, y, drawing.get(x, y));
			if (color !== null) changes.push([x, y, color]);
		}
	}
	for (let [x, y, color] of changes) drawing.set(x, y, color);
}

/** Gives boots of metal the shine of their edge. */
function shineFeet(drawing: Bitmap, from: number): void {
	change(drawing, from, (x, y, color) =>
		color === "k" && drawing.get(x - 1, y) === "o" ? "j" : null,
	);
}

/** Gives boots an upper edge in a color of its own, a small wing beside each heel and claws at the tips. */
function finishFeet(drawing: Bitmap, from: number, { claws, edge, wings }: FeetAttire): void {
	let isBoot = (x: number, y: number) => BOOT.has(drawing.get(x, y));
	change(drawing, from - 1, (x, y, color) => {
		let isOver = !AROUND.has(color) && isBoot(x, y + 1) && !isBoot(x, y);
		if (edge !== undefined && isOver) return TRIM.edge;
		let isTip = BOOT.has(color) && drawing.get(x, y + 1) === "o" && x % 2 === 0;
		if (claws !== undefined && isTip) return TRIM.toes;
		let isHeel = color === null && drawing.get(x + 1, y) === "o" && isBoot(x + 2, y);
		return wings !== undefined && isHeel ? TRIM.wings : null;
	});
}

/** Ties cloth at each wrist, and gives each hand claws on the side away from it. */
function finishHands(drawing: Bitmap): void {
	let isHand = (x: number, y: number) => HAND.has(drawing.get(x, y));
	let isCuff = (x: number, y: number) => {
		let color = drawing.get(x, y);
		if (AROUND.has(color) || HAND.has(color)) return false;
		return NEAR.some(([across, down]) => isHand(x + across, y + down));
	};
	let isClaw = (x: number, y: number) =>
		drawing.get(x, y) === "o" &&
		NEAR.some(([across, down]) => {
			let steps = 1;
			while (isHand(x - across * steps, y - down * steps)) steps++;
			return steps > 1 && isCuff(x - across * steps, y - down * steps);
		});
	change(drawing, 0, (x, y, color) => {
		if (isCuff(x, y)) return TRIM.cuff;
		if (isClaw(x, y)) return TRIM.claws;
		if (color !== null) return null;
		return NEAR.some(([across, down]) => isClaw(x + across, y + down)) ? "o" : null;
	});
}

/** Everything over a body that moves with its head, from one side. */
interface Upper {
	/** The head with its face and its band. */
	head: Bitmap;
	/** What the head wears, and what shows behind it. */
	crown: Bitmap | null;
	behind: Bitmap | null;
	/** The beard and the hair that hang over the body. */
	beard: ReadonlyArray<Change>;
	hang: Bitmap | null;
}

/** Puts a character together from its parts. */
export interface Figure {
	/** Draws a body curled up for a roll. */
	curl: (view: View) => Bitmap;
	/** Draws a body with the head some rows down, and what passes before the face. */
	build: (view: View, body: Bitmap, dip: number, before?: Bitmap) => Bitmap;
}

/** The pixels of a drawing by where they fall when it is stamped at a place. */
function pixelsOf(drawing: Bitmap, left: number, top: number): Change[] {
	let pixels: Change[] = [];
	for (let y = 0; y < drawing.height; y++) {
		for (let x = 0; x < drawing.width; x++) {
			let color = drawing.get(x, y);
			if (color !== null)
				pixels.push([x + left - drawing.anchor.x, y + top - drawing.anchor.y, color]);
		}
	}
	return pixels;
}

/** Prepares the parts that stay the same in every pose of a character. A frame is taller for what stands out of it. */
export function figureOf(look: Likeness, outfit: Outfit): Figure {
	let style = STYLES[look.hair];
	let crown = hasLook(HEADS, outfit.head) ? HEADS[outfit.head] : null;
	let coat = hasLook(BODIES, outfit.body) ? BODIES[outfit.body] : null;
	let boots = hasLook(FEET, outfit.feet) ? FEET[outfit.feet] : null;
	let isPlain = outfit.body === null || outfit.body === "leather" || coat !== null;
	let plates = isPlain ? null : PLATES[outfit.body as keyof typeof PLATES];
	let isPainted = outfit.body !== null && coat === null && look.paint !== null;
	let shadow = BAND_SHADOWS[look.hair] ?? "H";
	let isTall = crown !== null || coat !== null;
	let { height, left, top, width } = isTall ? TALL : { ...FIGURE, left: 0, top: 0 };
	let options = { width, height, palettes: { default: heroPalette(look, outfit) } };
	let uppers = new Map<View, Upper>();

	/** A clear frame, whose anchor is where the figure stands. */
	function blank(): Bitmap {
		return new Bitmap({
			...options,
			anchor: { x: width / 2, y: height },
		}) as unknown as Bitmap;
	}

	/** The same drawing with another behind it. */
	function before(drawing: Bitmap, behind: Bitmap, dip: number): Bitmap {
		let frame = blank().stamp(behind, 0, dip);
		return frame.stamp(drawing, drawing.anchor.x, drawing.anchor.y);
	}

	function headOf(view: View): Bitmap {
		let bare = faceOf(look, style.head.frame(view), view);
		if (outfit.head === null || crown !== null) return bare;
		let band = shadowed(outfit.head === "asterion" ? HORNS : HEADBAND, shadow)[view];
		return bare.clone().stamp(band, 0, 0);
	}

	/** What is over a body from a side, prepared the first time a pose needs it. */
	function upperOf(view: View): Upper {
		let known = uppers.get(view);
		if (known !== undefined) return known;
		let below = beardBelow(look, view);
		let upper: Upper = {
			head: headOf(view),
			crown: crown === null ? null : crownOf(crown.front, shadow)[view],
			behind: crown?.behind === undefined ? null : crownOf(crown.behind, "H")[view],
			beard: below === undefined ? [] : pixelsOf(below, left, top),
			hang: style.hang?.frame(view) ?? null,
		};
		uppers.set(view, upper);
		return upper;
	}

	/** A body with what it wears, which leaves its skin and its boots in sight. */
	function dress(view: View, body: Bitmap): Bitmap {
		let frame = blank().stamp(body, left, top);
		let worn = plates?.frame(view) ?? null;
		if (worn !== null) frame.stamp(worn, left, top).stamp(uncoveredOf(body, ""), left, top);
		if (coat !== null) {
			frame.stamp(coatOf(coat.front, "")[view], 0, 0).stamp(uncoveredOf(body, ""), left, top);
		}
		if (isPainted) {
			for (let [x, y, color] of STROKES[view]) {
				if (PAINTED.has(frame.get(x + left, y + top))) frame.set(x + left, y + top, color);
			}
		}
		if (outfit.feet !== null && outfit.feet !== "leather") shineFeet(frame, FEET_FROM + top);
		if (boots !== null) finishFeet(frame, FEET_FROM + top, boots);
		return frame;
	}

	/** Puts what is over a body on it. A beard hangs behind raised hands. */
	function build(view: View, body: Bitmap, dip: number, arm?: Bitmap): Bitmap {
		let { beard, behind, crown: worn, hang, head } = upperOf(view);
		let frame = dress(view, body).stamp(head, left, top + dip);
		for (let [x, y, color] of beard) {
			if (!HAND.has(frame.get(x, y + dip))) frame.set(x, y + dip, color);
		}
		if (hang !== null) frame.stamp(hang, left, top + dip);
		if (worn !== null) frame.stamp(worn, 0, dip);
		if (behind !== null) frame = before(frame, behind, dip);
		if (arm !== undefined) frame.stamp(arm, left, top);
		if (hasLook(HANDS, outfit.hands)) finishHands(frame);
		if (coat?.behind === undefined) return frame;
		return before(frame, coatOf(coat.behind, "")[view], 0);
	}

	function curl(view: View): Bitmap {
		let { behind, crown: worn, head } = upperOf(view);
		let frame = blank()
			.stamp(ROLL.frame(view), left, top)
			.stamp(head, left, top + CURLED);
		if (worn !== null) frame.stamp(worn, 0, CURLED);
		return behind === null ? frame : before(frame, behind, CURLED);
	}

	return { build, curl };
}

/** Each pixel of the paint of an armor, by its place in the figure. */
const STROKES = Object.fromEntries(
	VIEWS.map((view) => [view, pixelsOf(PAINT.frame(view), 0, 0)]),
) as unknown as Readonly<Record<View, ReadonlyArray<Change>>>;

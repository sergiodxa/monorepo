/**
 * What goes over a head: the eyes, brows, mouth and jaw of each face, facial hair, what a face carries,
 * the ears and a white streak. They are painted in one order, so any of them goes with any hairstyle
 * and with each other: the hair of the haircut stays in front of a face, and a frame or a strap over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Beard, Face, Hairstyle, Mark, Likeness } from "~/app/services/game/look";

import { PLAIN } from "~/app/services/game/look";

import type { Whiskers } from "./features/whiskers";
import type { Sides, View } from "./hero/part";
import type { Palette } from "./sprite";

import { ALMOND } from "./features/almond";
import { BEARD } from "./features/beard";
import { BIG } from "./features/big";
import { BLUSH, HIGH_BLUSH } from "./features/blush";
import { BROWS } from "./features/brows";
import { CALM } from "./features/calm";
import { CLOSED } from "./features/closed";
import { DOTS } from "./features/dots";
import { EARRINGS } from "./features/earrings";
import { FIERCE } from "./features/fierce";
import { GLASSES } from "./features/glasses";
import { GOATEE } from "./features/goatee";
import { LIPS } from "./features/lips";
import { LONG_BEARD } from "./features/long-beard";
import { MOUSTACHE } from "./features/moustache";
import { PATCH } from "./features/patch";
import { POINTED_EARS } from "./features/pointed-ears";
import { SCAR_EYE } from "./features/scar-eye";
import { SERIOUS } from "./features/serious";
import { SMILE } from "./features/smile";
import { SQUARE } from "./features/square";
import { STUBBLE } from "./features/stubble";
import { mixPaint } from "./strata/kit";

/** The eyes, the brows and the jaw of each face. A face whose mouth tells it apart has the usual ones. */
const EXPRESSIONS: Readonly<Partial<Record<Face, Sides>>> = {
	big: BIG,
	calm: CALM,
	almond: ALMOND,
	dots: DOTS,
	fierce: FIERCE,
	brows: BROWS,
	closed: CLOSED,
	square: SQUARE,
};

/** The mouth of the faces that show one. */
const MOUTHS: Readonly<Partial<Record<Face | Mark, Sides>>> = {
	smile: SMILE,
	serious: SERIOUS,
	lips: LIPS,
};

/** What each beard is made of. */
const WHISKERS: Readonly<Partial<Record<Beard, Whiskers>>> = {
	stubble: STUBBLE,
	moustache: MOUSTACHE,
	goatee: GOATEE,
	beard: BEARD,
	"long-beard": LONG_BEARD,
};

/** What goes over the hair too: a scar that crosses it, and frames and straps. */
const WORN: Readonly<Partial<Record<Mark, Sides>>> = {
	"scar-eye": SCAR_EYE,
	glasses: GLASSES,
	patch: PATCH,
};

/** The first column of the white streak, two pixels wide, on each row of the head. */
const STREAK: Readonly<Record<View, ReadonlyArray<number>>> = {
	down: [8, 8, 8, 9, 9, 10, 10, 11, 11, 12],
	side: [8, 8, 9, 9, 10, 11, 11, 12],
	up: [6, 6, 5, 5, 4, 4, 3, 3, 3],
};

/** The color a streak has in place of each one of the hair, and of the hair cut to the skin. */
const STREAK_KEYS: Readonly<Record<string, string>> = { l: "W", h: "W", H: "Y" };
const SHORT_STREAK_KEYS: Readonly<Record<string, string>> = { d: "Y", D: "Y" };

/** Hairstyles that leave the brows in sight, which a face with brows of its own draws again. */
const SHOWS_BROWS: ReadonlySet<Hairstyle> = new Set<Hairstyle>([
	"cropped",
	"bald",
	"buzz",
	"mohawk",
	"swept",
	"cornrows",
]);

/** The colors of the hair of a haircut, ribbon included, which a face stays behind of. */
const HAIR: ReadonlySet<string | null> = new Set(["l", "h", "H", "d", "D", "r", "R"]);

/** The rows of the brows of a haircut, which are two dark pixels between two of skin. */
const BROW_ROWS = [7, 8] as const;

/** Clears the brows of a haircut. */
function clearBrows(head: Bitmap): void {
	for (let y of BROW_ROWS) {
		for (let x = 1; x < head.width - 2; x++) {
			let isBrow = head.get(x, y) === "o" && head.get(x + 1, y) === "o";
			if (!isBrow || head.get(x - 1, y) !== "s" || head.get(x + 2, y) !== "s") continue;
			head.rect(x, y, 2, 1, "s");
		}
	}
}

/** The mouth of a face. A moustache covers it from the side, and from the front it shows under it. */
function mouthOf(face: Face, beard: Beard, mark: Mark, view: View): [Sides, number] | undefined {
	let mouth = mark === "lips" ? MOUTHS.lips : MOUTHS[face];
	if (mouth === undefined || beard !== "moustache") return mouth && [mouth, 0];
	return view === "down" ? [mouth, 1] : undefined;
}

/** Draws everything a look has over the head of its haircut. A look without any of it gets the same head. */
export function faceOf(look: Likeness, haircut: Bitmap, view: View): Bitmap {
	let { beard, earrings, face, hair, mark, pointedEars, streak } = { ...PLAIN, ...look };
	let whiskers = WHISKERS[beard];
	let blush = beard === "beard" || beard === "long-beard" ? HIGH_BLUSH : BLUSH;
	let head = haircut.clone();
	if ((face === "fierce" || face === "brows") && SHOWS_BROWS.has(hair) && view !== "up") {
		clearBrows(head);
	}

	/** Paints a part behind the hair of the haircut, some rows down. */
	function behind(part: Sides | undefined, down = 0): void {
		if (part === undefined) return;
		let layer = part.frame(view);
		let top = down - layer.anchor.y;
		for (let y = 0; y < layer.height; y++) {
			for (let x = 0; x < layer.width; x++) {
				let color = layer.get(x, y);
				if (color !== null && !HAIR.has(haircut.get(x, y + top))) head.set(x, y + top, color);
			}
		}
	}

	/** Paints a part over everything. */
	function over(part: Sides | undefined): void {
		if (part !== undefined) head.stamp(part.frame(view), 0, 0);
	}

	behind(EXPRESSIONS[face]);
	behind((face === "square" ? whiskers?.wide : undefined) ?? whiskers?.head);
	let mouth = mouthOf(face, beard, mark, view);
	if (mouth !== undefined) behind(...mouth);
	if (mark === "blush") behind(blush);
	over(WORN[mark]);
	if (pointedEars) over(POINTED_EARS);
	if (earrings) over(EARRINGS);
	if (streak) paintStreak(head, haircut, view, hair === "buzz" ? SHORT_STREAK_KEYS : STREAK_KEYS);
	return head;
}

/** Colors a streak in the hair of the haircut, wherever nothing covers it. */
function paintStreak(
	head: Bitmap,
	haircut: Bitmap,
	view: View,
	streak: Readonly<Record<string, string>>,
): void {
	for (let [y, from] of STREAK[view].entries()) {
		for (let x of [from, from + 1]) {
			let color = head.get(x, y);
			if (color === null || color !== haircut.get(x, y)) continue;
			head.set(x, y, streak[color] ?? color);
		}
	}
}

/** What hangs from the face over the body. */
export function beardBelow({ beard }: Likeness, view: View): Bitmap | undefined {
	return beard === undefined ? undefined : WHISKERS[beard]?.below?.frame(view);
}

/** The colors of everything here, from the light and dark of the skin and of the hair. */
export function featureColors(
	[skin, skinDark]: readonly [light: string, dark: string],
	[hair, hairDark]: readonly [middle: string, dark: string],
): Palette {
	return {
		d: mixPaint(hair, skin, 0.38),
		D: mixPaint(hairDark, skinDark, 0.35),
		c: mixPaint(skin, "#ffffff", 0.45),
		E: mixPaint(skin, "#c03040", 0.62),
		J: mixPaint(skin, "#f05868", 0.5),
		i: "#a83848",
		C: "#c02848",
		G: "#f8d050",
		W: "#f4f4f8",
		Y: "#b0b4c8",
	};
}

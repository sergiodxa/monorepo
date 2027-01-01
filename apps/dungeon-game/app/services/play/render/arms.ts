/**
 * What the character holds, drawn in its hands: the weapon of each one and the shield, behind the body
 * or before it. The game and the portraits of the menus share it, so both always show the same gear.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Facing, Gear, Hand, HeldItem, Hero, Vector } from "~/app/services/game/types";
import type { Arms, StandPictures } from "~/resources/art/artwork";
import type { Picture } from "~/resources/art/sprite";
import type { Held, Stance } from "~/resources/art/wield";

import { guardOf, heldFocus, shieldHand, twoHanderOf, weaponIn } from "~/app/services/game/gear";
import { isFang } from "~/app/services/game/sets/reforge";
import { GRIP_SHIFTS } from "~/resources/art/pieces/held";
import { place, sizeOf, snap } from "~/resources/art/sprite";
import { PULLS } from "~/resources/art/weapons";

import { metalOf } from "../outfit";

import type { Brush } from "./scene";

import { hold } from "./brush";
import { restOf, shieldPlace } from "./stance";

/** A weapon with a drawing apart, and the point of it that stays in the hand. */
export interface Wielded {
	picture: Picture;
	from: readonly [x: number, y: number];
}

/** Who holds what, and how. */
interface Arming {
	arms: Arms;
	gear: Gear;
	hero: Pick<Hero, "x" | "y" | "action" | "facing" | "guard" | "shield" | "mount" | "feats">;
	stance: Stance;
	/** Another look for the weapons, such as the light of an enchanted one. */
	tone?: (picture: Picture) => Picture;
	/** The drawing each hand holds instead of its weapon, for whoever has one the character cannot carry. */
	wielded?: (hand: Hand) => Wielded;
}

/** The drawing of its own a piece is held with, or null for one that looks like the rest of its kind. */
export function ownPicture(arms: Arms, { unique }: Pick<HeldItem, "unique">): Picture | null {
	if (unique === null || !Object.hasOwn(arms.pieces, unique)) return null;
	return arms.pieces[unique as keyof typeof arms.pieces];
}

/** Where a hand takes a piece: a drawing of its own may be longer than the others of its kind. */
function gripOn(
	{ unique }: Pick<HeldItem, "unique">,
	[x, y]: readonly [number, number],
): readonly [number, number] {
	let [right, down] = GRIP_SHIFTS[unique as keyof typeof GRIP_SHIFTS] ?? [0, 0];
	return [x + right, y + down];
}

/** Whether a piece hangs upright from the hand: a disc, which looks round only while it does not turn. */
function hangs({ unique }: Pick<HeldItem, "unique">, { pose }: Stance): boolean {
	return unique === "discobolus" && pose === "walk";
}

/** What a hand holds, as it is drawn: the weapon of that hand in its material. */
function pictureOf(arms: Arms, gear: Gear, held: Held, stance: Stance) {
	let piece = twoHanderOf(gear) ?? weaponIn(gear, held.hand);
	if (piece === null || piece.weapon === "cestus") return null;
	if (hangs(piece, stance) && stance.view === "side") return arms.rims.discobolus;
	let own = ownPicture(arms, piece);
	if (own !== null) return own;
	if (isFang(piece)) {
		return piece.weapon === "bow" ? arms.fangBow[stance.pull] : arms.fangs[piece.weapon];
	}
	if (piece.unique === "robin") return arms.longbow[stance.pull];
	let metal = metalOf(piece);
	return piece.weapon === "bow" ? arms.bows[metal][stance.pull] : arms.weapons[piece.weapon][metal];
}

/** The shield, or null for none. */
function shieldPicture(arms: Arms, gear: Gear): Picture | null {
	let hand = shieldHand(gear);
	let shield = hand === null ? null : gear[hand];
	if (shield?.type !== "shield") return null;
	return (
		ownPicture(arms, shield) ??
		arms.shields[shield.material === "leather" ? "wood" : shield.material]
	);
}

/** The object for spells, or null for none. */
function objectPicture(arms: Arms, gear: Gear): Picture | null {
	let item = heldFocus(gear);
	return item === null ? null : (ownPicture(arms, item) ?? arms.focuses[item.focus][metalOf(item)]);
}

/** What the character holds, out of its hands: the weapons, point up, and what goes beside them. */
export function belongingsOf(arms: Arms, gear: Gear): { weapons: Picture[]; others: Picture[] } {
	let { held, ...stance } = restOf(gear, "down");
	let weapons = held.map((one) => pictureOf(arms, gear, one, { held, ...stance }));
	let others = [shieldPicture(arms, gear), objectPicture(arms, gear)];
	let isThere = (picture: Picture | null): picture is Picture => picture !== null;
	return { weapons: weapons.filter(isThere), others: others.filter(isThere) };
}

/** Draws what the hands hold on one side of the body, with the arrow on the string of a drawn bow. */
export function drawArms(
	brush: Pick<Brush, "context">,
	{ arms, gear, hero, stance, tone = (picture) => picture, wielded }: Arming,
	isFront: boolean,
): void {
	let hand = shieldHand(gear);
	let shield = shieldPicture(arms, gear);
	let isOut = (hero.feats?.flown ?? null) !== null;
	let at = hand === null || hero.shield <= 0 || isOut ? null : shieldPlace(hero, stance, hand);
	if (shield !== null && at !== null && at.isFront === isFront) {
		hold(brush, shield, {
			x: hero.x + at.x,
			y: hero.y + at.y,
			from: [5, 9],
		});
	}
	drawObject(brush, { arms, gear, hero, stance }, isFront);
	for (let held of stance.held.filter((one) => one.isFront === isFront)) {
		let grip = { x: hero.x + held.x, y: hero.y + held.y, turn: held.turn };
		if (wielded !== undefined) {
			let { from, picture } = wielded(held.hand);
			hold(brush, picture, { ...grip, from });
			continue;
		}
		let picture = pictureOf(arms, gear, held, stance);
		let bow = twoHanderOf(gear);
		let piece = bow ?? weaponIn(gear, held.hand);
		let own = piece === null ? held.from : gripOn(piece, held.from);
		if (picture !== null && piece !== null && hangs(piece, stance)) {
			own = [sizeOf(picture).width / 2, own[1]];
			grip.turn = 0;
		}
		hold(brush, picture === null ? null : tone(picture), { ...grip, from: own });
		if (bow?.weapon !== "bow" || stance.pull === "rest") continue;
		let from = [4.5 + PULLS[stance.pull], 2.5] as const;
		hold(brush, arms.arrows[metalOf(bow)], { ...grip, from });
	}
}

/** How much further out than a shield an object goes behind the body, which would hide something so narrow. */
const PEEK = 3;

/** Draws the object for spells where a shield would be, a little closer to the hand that holds it. */
function drawObject(
	brush: Pick<Brush, "context">,
	{ arms, gear, hero, stance }: Arming,
	isFront: boolean,
): void {
	let item = heldFocus(gear);
	if (item === null) return;
	let onFoot = { ...hero, mount: null };
	let at = shieldPlace(onFoot, stance, gear.left === item ? "left" : "right");
	if (at === null || at.isFront !== isFront) return;
	let picture = objectPicture(arms, gear)!;
	let x = hero.x + at.x + (isFront ? 0 : Math.sign(at.x) * PEEK);
	hold(brush, picture, {
		x,
		y: hero.y + at.y - 1,
		from: [sizeOf(picture).width / 2, 8],
	});
}

/** What a portrait shows. */
export interface Portrait {
	pictures: StandPictures;
	/** What it holds with the drawings of it, or nothing for empty hands. */
	held?: { arms: Arms; gear: Gear } | undefined;
	/** The side it faces. */
	facing: Facing;
}

/** Something heavy upright beside the character, so a narrow portrait shows it whole. */
const UPRIGHT = { x: -6.5, y: -6, turn: 0, isFront: true } as const;

/** The character of a portrait, which faces forward with something heavy at its side. */
function posed(gear: Gear, facing: Facing): Stance {
	let stance = restOf(gear, facing);
	let weapon = twoHanderOf(gear)?.weapon;
	if (facing !== "down" || (weapon !== "heavy-sword" && weapon !== "hammer")) return stance;
	let held = stance.held.map((one) => ({ ...one, ...UPRIGHT }));
	return { ...stance, held, fists: [{ x: UPRIGHT.x, y: UPRIGHT.y }] };
}

/** Draws the character standing with its gear in its hands, by the point between its feet. */
export function drawPortrait(
	context: CanvasRenderingContext2D,
	{ facing, held, pictures }: Portrait,
	{ x, y }: Vector,
): void {
	let view = facing === "left" || facing === "right" ? ("side" as const) : facing;
	let stance = held === undefined ? null : posed(held.gear, facing);
	let draw = (isFront: boolean) => {
		if (held === undefined || stance === null) return;
		let shield = guardOf(held.gear).condition;
		let hero = { x, y, action: { kind: "free" }, facing, guard: null, shield } as const;
		drawArms({ context }, { ...held, hero, stance }, isFront);
	};
	draw(false);
	context.save();
	context.translate(x, y);
	if (facing === "left") context.scale(-1, 1);
	let figure = pictures.walk[view][0]!;
	let { height, width } = sizeOf(figure);
	place(context, figure, -width / 2, -height);
	context.restore();
	draw(true);
	for (let fist of stance?.fists ?? []) {
		place(context, pictures.fist, snap(x + fist.x) - 2, snap(y + fist.y) - 2);
	}
}

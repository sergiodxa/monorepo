/**
 * The feats of the gods: which ones something that happened counts for, the one a god is asking for now,
 * and the one that follows it, so a level never asks for the same as the one before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { GodId } from "../types";

import { SPELLBOOK } from "../magic/spells";

import type { FeatName, FightLog, GrowthProgress, Happening, Harm, StrikeMark } from "./types";

import { FEATS, FLOWING, SURROUNDED } from "./balance";
import { FEAT_NAMES } from "./types";

/** The feat of each mark of a hit; a blow of the fists or one given back is nobody's feat. */
const MARKED: Readonly<Partial<Record<StrikeMark, FeatName>>> = {
	heavy: "heavy",
	charged: "charged",
	swift: "swift",
	combo: "combo",
	jump: "jump",
	woven: "woven",
	reaped: "reaped",
	sprouted: "sprouted",
};

/** The feats a list of conditions leaves, which are the ones that were met. */
function met(conditions: Readonly<Partial<Record<FeatName, boolean>>>): FeatName[] {
	return FEAT_NAMES.filter((name) => conditions[name] === true);
}

/** Whether a hit is the character's own, and neither what burns afterwards, an ally's nor a foe's. */
export function isOwn({
	with: harm,
}: Pick<Extract<Happening, { kind: "struck" }>, "with">): boolean {
	return harm === "melee" || harm === "bow" || harm === "spell";
}

/** Whether a hit was made with the weapon in the hands. */
function isOfWeapon(harm: Harm): boolean {
	return harm === "melee" || harm === "bow";
}

/** Whether something was done by a rune of the character's, one that a roll left included. */
export function isRune({
	spell,
	with: harm,
}: Pick<Extract<Happening, { kind: "felled" }>, "spell" | "with">): boolean {
	return harm === "spell" && spell !== undefined && SPELLBOOK[spell].element === "runes";
}

/** The feats of an attack that got to the character. */
function answeredIn(happening: Extract<Happening, { kind: "attacked" }>): FeatName[] {
	let { isFirm = false, isTwoHanded = false, result } = happening;
	let isDodged = result === "dodged";
	return met({
		parried: result === "parried" || (isDodged && isTwoHanded),
		dodged: isDodged,
		borne: !isDodged && result !== "wounded",
		firm: isFirm && result !== "wounded",
	});
}

/** The feats of a hit on a foe. */
function struckIn(happening: Extract<Happening, { kind: "struck" }>): FeatName[] {
	let { isPoisoned, isSlowed, isUnseen, marks = [], near, with: harm } = happening;
	let own = isOwn(happening);
	return [
		...marks.flatMap((mark) => MARKED[mark] ?? []),
		...met({
			unseen: isUnseen === true,
			crowd: own && near >= SURROUNDED.foes,
			chilled: own && isSlowed === true,
			venomed: own && isPoisoned === true,
			hunted: own && happening.isHunted === true,
			tricked: own && happening.isTricked === true,
			enchanted: isOfWeapon(harm) && happening.isEnchanted === true,
			carved: isRune(happening),
			read: own && happening.isRuned === true && !isRune(happening),
			drenched: own && happening.isSoaked === true,
			shone: own && happening.isLit === true,
			flames: harm === "fire",
			joined: harm === "ally",
		}),
	];
}

/** The feats of a foe that fell. */
function felledIn(happening: Extract<Happening, { kind: "felled" }>): FeatName[] {
	let { combo = 0, marks = [], spell, with: harm, wounds } = happening;
	let element = spell === undefined ? null : SPELLBOOK[spell].element;
	return met({
		faced: !happening.isUnseen,
		ambushed: happening.isUnseen,
		strong: happening.isStrong || happening.isBoss,
		whole: wounds === 0,
		planted: happening.isPlanted === true,
		crushed: marks.includes("heavy"),
		flowing: harm === "melee" && combo >= FLOWING,
		magic: ["spell", "fire", "ally"].includes(harm),
		burning: happening.isBurning === true,
		slowed: happening.isSlowed === true,
		poisoned: happening.isPoisoned === true,
		lit: happening.isLit === true,
		lightning: element === "lightning" || element === "sound",
		earth: element === "earth",
		overwoven: marks.includes("woven"),
		ally: harm === "ally",
		gathered: happening.isAccompanied === true,
		felling: marks.includes("reaped"),
		cornered: isOwn(happening) && happening.isHunted === true,
		written: isRune(happening),
		tempered: isOfWeapon(harm) && happening.isEnchanted === true,
		sunk: isOwn(happening) && happening.isSoaked === true,
		fooled: isOwn(happening) && happening.isTricked === true,
	});
}

/** The feats something counts for, whichever god asks for them; `fight` is how the fight was before it. */
export function featsIn(happening: Happening, fight: FightLog | null): FeatName[] {
	switch (happening.kind) {
		case "attacked":
			return answeredIn(happening);
		case "struck":
			return struckIn(happening);
		case "felled":
			return felledIn(happening);
		case "slammed":
			return ["slammed"];
		case "cleared":
			return met({ cleared: true, untouched: fight !== null && !fight.isTouched });
		default:
			return [];
	}
}

/** The feats of a god, with the one of the first level first. */
export function featsOf(god: GodId): FeatName[] {
	return Object.keys(FEATS[god]) as FeatName[];
}

/** How many times a feat of a god has to be done. */
export function amountOf(god: GodId, feat: FeatName): number {
	let amounts: Readonly<Partial<Record<FeatName, number>>> = FEATS[god];
	return amounts[feat] ?? 0;
}

/** The feat a god asks for on this level: their first one, until some level has asked for another. */
export function featAsked({ asked }: Pick<GrowthProgress, "asked">, god: GodId): FeatName {
	let feats = featsOf(god);
	let last = asked.at(-1);
	return last !== undefined && feats.includes(last) ? last : feats[0]!;
}

/**
 * The feat of the level after this one. The seed chooses it among those the god has not asked for since they
 * last went through all of them, and it is never the one of this level.
 * @param level - The level that will ask for it.
 */
export function nextFeat(
	{ asked }: Pick<GrowthProgress, "asked">,
	{ god, level, seed }: { god: GodId; level: number; seed: number },
): FeatName {
	let feats = featsOf(god);
	let past = [feats[0]!, ...asked.filter((feat) => feats.includes(feat))];
	let round = past.slice(past.length - (past.length % feats.length));
	let left = feats.filter((feat) => !round.includes(feat) && feat !== past.at(-1));
	return createRandom(seed).derive(`feat-${level}`).pick(left);
}

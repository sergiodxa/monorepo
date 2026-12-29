/**
 * What some gods do on their own when something happens near the character: a foe meets a wall, a hit is
 * blocked, or a foe falls. The fight calls these at that moment, and they do nothing without the favor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Teammate } from "./allies/state";
import type { Game } from "./engine";
import type { Plight } from "./gods";
import type { Foe } from "./types";

import { isAlly, quarryOf } from "./allies/state";
import { AMATERASU, HADES, HEPHAESTUS, ODIN, PACHAMAMA, POSEIDON, SHU } from "./balance";
import { mindOf } from "./foes/mind";
import { isAwake, isBeaten, isUnseen } from "./foes/state";
import { isSteady, steadyAfter } from "./foes/traits";
import { dawnOf, forgeOf, harvestOf, markOf, rootOf, slamOf, tideOf } from "./gods";
import { tell } from "./growing";
import { isEnchanted } from "./magic/boons";
import { SPELLBOOK } from "./magic/spells";
import { happen } from "./named/named";
import { powerWith } from "./named/using";

/** Whether an ally is one of the animals that nature calls. */
export function isAnimal({ form }: Pick<Teammate, "form">): boolean {
	return form.spell !== undefined && SPELLBOOK[form.spell].element === "nature";
}

/** Whether a foe that is up and about has its mind on an ally, on another foe or on nobody, and so off the character. */
export function isTricked(game: Pick<Game, "allies" | "hero">, foe: Foe): boolean {
	if (!isAwake(foe)) return false;
	let { confused, lost } = mindOf(foe);
	let quarry = quarryOf(game, foe);
	return confused !== null || lost > 0 || (isAlly(quarry) && quarry.mate === null);
}

/** The name a foe remembers by the mark a rune left on it. */
const RUNED = "runed";

/** Seconds left of the mark a rune left on a foe, zero without one. */
export function runedFor(foe: Foe): number {
	return mindOf(foe).cooldowns.get(RUNED) ?? 0;
}

/** Leaves the mark of a rune on the foe it reached, for the next hit with anything else to read. */
export function inscribe(game: Game, foe: Foe): void {
	let time = markOf(game.progress);
	if (time === 0) return;
	if (runedFor(foe) === 0) game.emit("inscribed", foe);
	mindOf(foe).cooldowns.set(RUNED, time);
	let near = powerWith(game.progress.gear, "marksNear");
	if (near === null) return;
	let far = (other: Foe) => Math.hypot(other.x - foe.x, other.y - foe.y);
	let [next] = game.room.foes
		.filter(
			(other) => other !== foe && !isBeaten(other) && !isUnseen(other) && runedFor(other) === 0,
		)
		.filter((other) => far(other) <= near)
		.sort((one, other) => far(one) - far(other));
	if (next === undefined) return;
	game.emit("inscribed", next);
	mindOf(next).cooldowns.set(RUNED, time);
}

/** Spends the mark a hit has just read. */
export function readMark(game: Game, foe: Foe): void {
	mindOf(foe).cooldowns.delete(RUNED);
	game.train("magic", ODIN.earns, foe);
	game.emit("read", foe);
}

/** What a foe is going through right now, as far as the gods look at it. */
export function plightOf(game: Pick<Game, "allies" | "hero">, foe: Foe): Plight {
	return {
		isHunted: game.allies.some((ally) => ally.target === foe && isAnimal(ally)),
		isRuned: runedFor(foe) > 0,
		isTricked: isTricked(game, foe),
	};
}

/** The name a foe remembers its last slam by, among what it has to wait for. */
const SLAM = "slam";

/**
 * Tells that a foe was pushed against something solid, and stuns it with the favor of Shu. The same foe has
 * to be left alone for a while before it counts again.
 * @param fading - The share of the push it still had, from 1 to 0.
 * @returns whether it is stunned.
 */
export function slam(game: Game, foe: Foe, fading: number): boolean {
	let { action } = foe;
	if (action.kind !== "stagger") return false;
	let { x, y } = action.push;
	let { cooldowns } = mindOf(foe);
	if (Math.hypot(x, y) * fading < SHU.speed || (cooldowns.get(SLAM) ?? 0) > 0) return false;
	cooldowns.set(SLAM, SHU.again);
	tell(game, { kind: "slammed" });
	happen(game, "slam", { at: { x: foe.x, y: foe.y } });
	let stunned = slamOf(game.progress);
	if (stunned === 0 || isSteady(foe)) return false;
	let left = action.length - action.time;
	foe.action = {
		kind: "stagger",
		time: 0,
		length: Math.max(left, stunned),
		push: { x: 0, y: 0 },
	};
	steadyAfter(foe, stunned);
	game.train("agility", SHU.earns, foe);
	game.emit("slammed", foe);
	return true;
}

/** Keeps the next earth spell waiting to be stronger, after a hit the character blocked or gave back. */
export function takeRoot(game: Game): void {
	let time = rootOf(game.progress);
	if (time === 0) return;
	game.hero.rooted = time;
	game.train("endurance", PACHAMAMA.earns);
	game.emit("rooted", game.hero);
}

/** Mends the weapons in the hands a little for a foe that fell while they were enchanted. */
export function temper(game: Game): void {
	let { hero, progress } = game;
	let { mends } = forgeOf(progress, isEnchanted(hero));
	if (mends === 0) return;
	let { left, right } = progress.gear;
	for (let item of [right, left]) {
		if (item?.type === "weapon") item.condition = Math.min(1, item.condition + mends);
	}
	game.train("strength", HEPHAESTUS.earns);
	game.emit("tempered", hero);
}

/** Gives stamina and mana back for a foe that light has beaten. */
export function dawn(game: Game, foe: Foe): void {
	let { mana, stamina } = dawnOf(game.progress);
	if (stamina === 0) return;
	game.hero.stamina = Math.min(game.effects.stamina, game.hero.stamina + stamina);
	game.magic.restore(mana);
	game.train("magic", AMATERASU.earns, foe);
	game.emit("dawned", foe);
}

/** Gives a little mana back for a hit on a soaked foe, and then not again for a moment. */
export function ebb(game: Game, foe: Foe): void {
	let { hero, magic, progress } = game;
	if ((hero.ebbing ?? 0) > 0) return;
	hero.ebbing = POSEIDON.again;
	magic.restore(tideOf(progress));
	game.train("dexterity", POSEIDON.earns, foe);
	game.emit("refreshed", foe);
}

/** Gives life back to every ally near a foe that falls. */
export function harvest(game: Game, foe: Foe): void {
	let heals = harvestOf(game.progress);
	if (heals === 0) return;
	let near = game.allies.filter(
		({ mate, x, y }) => mate === null && Math.hypot(x - foe.x, y - foe.y) <= HADES.reach,
	);
	if (near.length === 0) return;
	for (let ally of near) {
		ally.life = Math.min(1, ally.life + heals);
		game.emit("harvested", ally);
	}
	game.train("magic", HADES.earns, foe);
}

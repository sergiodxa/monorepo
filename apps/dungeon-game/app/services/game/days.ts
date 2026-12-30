/**
 * What the economy does to the character as time passes: the payments, letters and news of each morning,
 * the bill of a rescue, and what a good bed and a blessing give a trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { GrowthEffects } from "./growth/effects";
import type { GameEvent, Progress } from "./types";

import { followGuardian } from "./answering";
import { passDay } from "./economy/day";
import { blessingEffects, restBonus } from "./economy/home";
import { keep } from "./economy/state";
import { payRescue } from "./economy/travel";
import { absentNews, passLostMorning } from "./guildmates/lost";
import { passOthersMorning } from "./guildmates/others/meeting";
import { findItem, takeItem } from "./inventory";
import { kingsIn } from "./kings/kings";
import { isPriceless } from "./prices";
import { askToday } from "./requests/asking";
import { speciesIn } from "./stirring";
import { followWanderer } from "./wandering";
import { outbreaksUnder } from "./world/story";
import { stratumOf } from "./world/strata";

/** Takes back an item the bank has claimed, wherever the character keeps it. */
function seize(progress: Progress, id: string): void {
	let place = findItem(progress, id)?.place;
	if (place === undefined) return;
	if ("store" in place) takeItem(progress, place.store, id);
	else progress.gear = { ...progress.gear, [place.slot]: null };
}

/** Whether the bank can take back a piece: one the character still has, and that has a price. */
function canSeize(progress: Progress, id: string): boolean {
	let item = findItem(progress, id)?.item;
	return item !== undefined && !isPriceless(item);
}

/** Passes a day for the economy, once the playthrough is in it, and tells what it brought. */
export function passMorning(game: Game): void {
	let { hero, place, progress, seed } = game;
	let { anyFloor, often } = outbreaksUnder(progress.world);
	let { account, news } = passDay(progress, {
		seed,
		speciesAt: speciesIn(seed, progress),
		kingsAt: (floor) => kingsIn(stratumOf(seed, floor, progress.world)),
		unrest: often,
		isAnywhere: anyFloor,
		isInTown: place !== "floor",
		job: progress.jobs.taken,
		absent: absentNews(progress),
		owns: (id) => canSeize(progress, id),
	});
	keep(progress, account);
	for (let morning of news) {
		if (morning.kind === "seized") seize(progress, morning.item);
		game.emit("morning", hero, { morning });
	}
	followWanderer(game);
	followGuardian(game);
	passLostMorning(game);
	passOthersMorning(game);
	askToday(seed, progress);
}

/** Pays the Guild for a rescue from the floor the character fell on. */
export function payForRescue({ floor, progress }: Game): NonNullable<GameEvent["bill"]> {
	let { account, coins, owed } = payRescue(progress, floor);
	keep(progress, account);
	return { coins, owed };
}

/** Seconds of a trip that a night in the character's bed still helps for; 0 without one. */
export function restedFor({ economy }: Progress): number {
	return restBonus(economy).minutes * 60;
}

/** What the blessing and the rest of a trip add to the character, some seconds into it. */
export function helped(
	effects: GrowthEffects,
	{ economy }: Progress,
	seconds: number,
): GrowthEffects {
	let bed = restBonus(economy);
	let isRested = seconds < bed.minutes * 60;
	if (!isRested && economy.blessing === null) return effects;
	let god = blessingEffects(economy, economy.blessing);
	return {
		...effects,
		stamina: effects.stamina * god.stamina * (isRested ? bed.stamina : 1),
		mana: effects.mana * god.mana * (isRested ? bed.mana : 1),
		power: effects.power * god.power,
		spellPower: effects.spellPower * god.power,
		weaponWear: effects.weaponWear * god.wear,
		armorWear: effects.armorWear * god.wear,
		learning: effects.learning * god.experience,
	};
}

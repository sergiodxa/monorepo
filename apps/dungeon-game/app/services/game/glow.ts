/**
 * The small golden glow that circles the character below ground and gathers the small loot that falls:
 * crystals, gems and parts, also in the middle of a fight. Equipment is left for the character. It never
 * fights or warns, and foes neither see it nor stop it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Lying } from "./pack";
import type { Room, Vector } from "./types";

import { FIXED_STEP, GLOW } from "./balance";
import { directionTo } from "./combat";
import { fitsInBag, gather, hasSettled, isItem, lyingIn, pocketOf, refuse } from "./pack";

/** The parts of the bag that fill up apart from each other. */
export type Pocket = "bag" | "pouch";

/** Where the glow is and what it is doing. Its place is a point of the floor, and it flies over it. */
export interface Glow extends Vector {
	/** How far around the character it is, in radians. */
	turn: number;
	/** What it is on its way to, or null while it stays with the character. */
	errand: Lying | null;
	/** Seconds until it leaves for what it has just seen fall. */
	pause: number;
	/** Seconds it still blinks red, over something there is no room for. */
	refusing: number;
	/** The rooms where the player already knows that each part of the bag is full. */
	readonly told: Readonly<Record<Pocket, WeakSet<Room>>>;
}

/** The glow at a point, with nothing to do yet. */
export function createGlow({ x, y }: Vector): Glow {
	let told = { bag: new WeakSet<Room>(), pouch: new WeakSet<Room>() };
	return { x, y, turn: 0, errand: null, pause: 0, refusing: 0, told };
}

/** Where the glow goes around the character at this moment. */
export function orbitOf({ turn }: Pick<Glow, "turn">, { x, y }: Vector): Vector {
	return { x: x + Math.cos(turn) * GLOW.orbit.x, y: y + Math.sin(turn) * GLOW.orbit.y };
}

/** Moves the glow toward a point, and answers whether it got there. */
function fly(glow: Glow, to: Vector): boolean {
	let step = GLOW.speed * FIXED_STEP;
	if (Math.hypot(to.x - glow.x, to.y - glow.y) <= step) {
		Object.assign(glow, { x: to.x, y: to.y });
		return true;
	}
	let toward = directionTo(glow, to);
	glow.x += toward.x * step;
	glow.y += toward.y * step;
	return false;
}

/** Whether something is worth a flight: it fits, or the player has yet to hear that it does not. */
function isWanted(game: Game, told: Glow["told"], lying: Lying): boolean {
	return fitsInBag(game, lying) || !told[pocketOf(lying)].has(game.room);
}

/** What the glow goes for: what it was already after, or else the closest thing to it. What fits goes first. */
function nextErrand(game: Game, glow: Glow): Lying | null {
	let all = lyingIn(game.room).filter(
		(lying) => hasSettled(lying) && isWanted(game, glow.told, lying),
	);
	if (glow.errand !== null && all.includes(glow.errand)) return glow.errand;
	let rank = (lying: Lying) =>
		(fitsInBag(game, lying) ? 0 : GLOW.last) + Math.hypot(lying.x - glow.x, lying.y - glow.y);
	return all.reduce<Lying | null>(
		(best, lying) => (best === null || rank(lying) < rank(best) ? lying : best),
		null,
	);
}

/**
 * Moves the glow for a step: out to what lies on the floor, from one thing to the next, and back. Something
 * there is no room for makes it blink red over it and tells the player, once in each room.
 */
export function stepGlow(game: Game): void {
	let { glow, hero } = game;
	if (glow === null) return;
	glow.turn = (glow.turn + GLOW.turns * Math.PI * 2 * FIXED_STEP) % (Math.PI * 2);
	if (glow.refusing > 0) {
		glow.refusing = Math.max(0, glow.refusing - FIXED_STEP);
		return;
	}
	let wasIdle = glow.errand === null;
	glow.errand = nextErrand(game, glow);
	if (glow.errand === null) {
		glow.pause = 0;
		fly(glow, orbitOf(glow, hero));
		return;
	}
	if (wasIdle) glow.pause = GLOW.pause;
	if (glow.pause > 0) {
		glow.pause -= FIXED_STEP;
		fly(glow, orbitOf(glow, hero));
		return;
	}
	if (!fly(glow, glow.errand)) return;
	if (!gather(game, glow.errand)) {
		glow.refusing = GLOW.refuses;
		refuse(game, glow.errand);
		glow.errand = null;
	}
}

/**
 * Takes at once whatever is left in the room the character is leaving, so nobody waits for it. What does
 * not fit stays there, and the player hears it unless they already knew.
 */
export function sweepRoom(game: Game): void {
	let { glow, hero, room } = game;
	if (glow === null) return;
	glow.errand = null;
	glow.refusing = 0;
	let hasCrystals = false;
	for (let lying of lyingIn(room)) {
		if (gather(game, lying, { isSilent: true })) {
			if (isItem(lying)) game.emit("looted", hero, { item: lying.item });
			else hasCrystals = true;
		} else if (!glow.told[pocketOf(lying)].has(room)) refuse(game, lying);
	}
	if (hasCrystals) game.emit("crystal", hero);
}

/** Has the glow come into a room after the character, from a little behind them. */
export function followHero({ glow, hero }: Game, behind: Vector = { x: 0, y: 0 }): void {
	if (glow === null) return;
	glow.x = hero.x - behind.x * GLOW.behind;
	glow.y = hero.y - behind.y * GLOW.behind;
}

/** Joins the glow to the character for good, out of a point of the room, and tells the player about it. */
export function meetGlow(game: Game, at: Vector): void {
	if (game.progress.hasGlow) return;
	game.progress.hasGlow = true;
	game.glow = createGlow(at);
	game.isMeeting = true;
	game.emit("joined", at);
}

/** Has the glow come out of the fire of the first camp, the first time the character is in it. */
export function meetAtCamp(game: Game): void {
	let isFire = (kind: string) => kind === "campfire" || kind === "embers";
	let fire = game.room.fixtures.find(({ kind }) => isFire(kind));
	if (game.floor === GLOW.joins && fire !== undefined) meetGlow(game, fire);
}

/**
 * What the shields that strike back do: each one answers the blows it stops, or whoever comes close, in its own
 * way. The harm comes from blocking in time and in front, so a raised shield alone never wins a fight sooner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../combat";
import type { Game } from "../engine";
import type { Foe, Hand, Room, Vector } from "../types";

import { directionTo, FACINGS, inArc } from "../combat";
import { mindOf } from "../foes/mind";
import { isAwake, isBeaten, isUnseen, signalOf } from "../foes/state";
import { hurt } from "../strikes";
import { leave } from "../weapons/effects";
import { powerWith as mightWith } from "../weapons/hands";

import type { NamedPower } from "./powers";

import { featsOf } from "./feats";
import { powerWith } from "./using";
import { leaveWorking } from "./workings";

/** A shield on its way from foe to foe, or back to the arm it left. */
export interface Flown extends Vector {
	power: number;
	/** Seconds since it left. */
	time: number;
	/** The foes it has already struck. */
	struck: number[];
	isBack: boolean;
	room: Room;
}

/** The cosine between where the character looks and a foe under which the foe is at their back. */
const AT_BACK = -0.35;

/** How close the flying shield has to pass to strike or to be caught, in pixels, and the longest it stays away, in seconds. */
const FLIGHT = { touches: 10, longest: 2.5 } as const;

/** The times each foe has struck a shield that poisons. */
const BITTEN = new WeakMap<Foe, number>();

/** Whether a foe can be reached by what a shield does. */
function isOpen(foe: Foe): boolean {
	return !isBeaten(foe) && !isUnseen(foe) && foe.isDummy !== true;
}

/** How far apart two things are, in pixels. */
function far(one: Vector, other: Vector): number {
	return Math.hypot(one.x - other.x, one.y - other.y);
}

/** Answers a blow the shield has just stopped, in time or not. */
export function answerGuard(
	game: Game,
	{ by, strong = false }: Pick<Hit, "by" | "strong">,
	isParry: boolean,
): void {
	let { hero, progress, room } = game;
	let { gear } = progress;
	let feats = featsOf(hero);
	let foe = by?.by === "foe" ? room.foes.find(({ id }) => id === by.id) : undefined;
	let venom = powerWith(gear, "venom");
	if (venom !== null && foe !== undefined) envenom(game, foe, venom);
	let bash = powerWith(gear, "bash");
	if (bash !== null) feats.bash = bash.time;
	let hoard = powerWith(gear, "hoards");
	if (hoard !== null) {
		if (isParry) unleash(game, hoard);
		else {
			feats.stored = Math.min(hoard.most, feats.stored + (strong ? hoard.strong : 1));
			game.emit("stored", hero);
		}
	}
	if (isParry && powerWith(gear, "flies") !== null && feats.flown === null) {
		let { x, y } = hero;
		let power = mightWith(game, "right", 1);
		feats.flown = { x, y, power, time: 0, struck: [], isBack: false, room };
		game.emit("shield-thrown", hero);
	}
}

/** Poisons a foe that struck the shield from up close, for longer each time. */
function envenom(game: Game, foe: Foe, venom: NonNullable<NamedPower["venom"]>): void {
	if (isBeaten(foe) || far(foe, game.hero) > venom.reach) return;
	let times = BITTEN.get(foe) ?? 0;
	BITTEN.set(foe, times + 1);
	leave(foe, { poison: Math.min(venom.most, venom.from + venom.each * times) });
	mindOf(foe).isAiledByMate = false;
	game.emit("envenomed", foe);
}

/** Lets the force of the blows kept go around the character, all of it at once. */
function unleash(game: Game, { most: _most, strong: _strong, ...leaves }: Hoard): void {
	let feats = featsOf(game.hero);
	if (feats.stored === 0) return;
	let power = mightWith(game, "right", 1) * feats.stored;
	feats.stored = 0;
	leaveWorking(game, leaves, { at: game.hero, power, way: FACINGS[game.hero.facing] });
	game.emit("unleashed", game.hero);
}

/** The numbers of a shield that keeps the force of blows. */
type Hoard = NonNullable<NamedPower["hoards"]>;

/**
 * Strikes with the shield right after a block, when the button of a weapon asks for it. It takes no time and
 * leaves the guard as it was.
 * @returns whether the press was spent on it.
 */
export function bashWith(game: Game, hand: Hand): boolean {
	let { effects, hero, progress, room } = game;
	let feats = featsOf(hero);
	let bash = powerWith(progress.gear, "bash");
	let cost = (bash?.cost ?? 0) * effects.cost;
	if (bash === null || feats.bash <= 0 || hero.action.kind !== "free" || hero.stamina < cost) {
		return false;
	}
	feats.bash = 0;
	hero.stamina -= cost;
	let front = FACINGS[hero.facing];
	let power = mightWith(game, hand, bash.power);
	game.emit("bashed", { x: hero.x + front.x * 14, y: hero.y + front.y * 14 });
	let shows = { kind: "bash", lasts: 0.22, radius: bash.reach } as const;
	leaveWorking(game, shows, { at: hero, power: 0, way: front });
	for (let foe of room.foes.slice()) {
		if (!isOpen(foe) || !inArc(hero, foe, { facing: hero.facing, ...bash })) continue;
		let direction = directionTo(hero, foe);
		let hit = { damage: "blunt", direction, power, effects: { push: bash.push } } as const;
		hurt(game, foe, hit, bash.stun);
	}
	return true;
}

/** Screams at the foe about to strike the character's back, which breaks its blow. */
function scream(game: Game): void {
	let { hero, progress, room } = game;
	let screams = powerWith(progress.gear, "screams");
	let { rests } = featsOf(hero);
	if (screams === null || (rests.get("scream") ?? 0) > 0) return;
	let front = FACINGS[hero.facing];
	let foe = room.foes.find((one) => {
		if (!isOpen(one) || far(one, hero) > screams.radius) return false;
		let way = directionTo(hero, one);
		return front.x * way.x + front.y * way.y < AT_BACK && (signalOf(one) ?? 0) >= screams.signal;
	});
	if (foe === undefined) return;
	rests.set("scream", screams.rests);
	let way = directionTo(hero, foe);
	let shows = { kind: "scream", lasts: 0.45, radius: screams.radius } as const;
	leaveWorking(game, shows, { at: hero, power: 0, way });
	game.emit("screamed", foe);
	let power = mightWith(game, "right", screams.power);
	hurt(game, foe, { direction: way, power }, screams.stun, { ignoresShield: true });
}

/** Sets on fire whoever is inside the ring around a raised shield. */
function burnAround(game: Game, seconds: number): void {
	let { hero, progress, room } = game;
	let ring = powerWith(progress.gear, "ring");
	let feats = featsOf(hero);
	if (ring === null || hero.guard === null) {
		feats.ringed = 0;
		return;
	}
	if (feats.ringed === 0) game.emit("kindled", hero);
	feats.ringed += seconds;
	if (feats.ringed < ring.waits) return;
	for (let foe of room.foes) {
		if (!isOpen(foe) || !isAwake(foe) || far(foe, hero) > ring.radius) continue;
		if (foe.burning <= 0) mindOf(foe).isAiledByMate = false;
		leave(foe, { burn: ring.burn });
	}
}

/** The closest foe to the flying shield it has yet to strike, as far from the character as it goes. */
function nextFor({ hero, room }: Game, flown: Flown, reach: number): Foe | null {
	let left = room.foes.filter(
		(foe) =>
			isOpen(foe) && isAwake(foe) && !flown.struck.includes(foe.id) && far(foe, hero) <= reach,
	);
	return left.sort((one, other) => far(one, flown) - far(other, flown))[0] ?? null;
}

/** Moves the shield that is out to its next foe, or back to the character. */
function fly(game: Game, seconds: number): void {
	let { hero, progress, room } = game;
	let feats = featsOf(hero);
	let { flown } = feats;
	if (flown === null) return;
	let flies = powerWith(progress.gear, "flies");
	flown.time += seconds;
	if (flies === null || flown.room !== room || flown.time > FLIGHT.longest) {
		feats.flown = null;
		return;
	}
	let prey = flown.struck.length < flies.foes ? nextFor(game, flown, flies.reach) : null;
	flown.isBack = prey === null;
	let to = prey ?? hero;
	let way = directionTo(flown, to);
	let step = Math.min(flies.speed * seconds, far(flown, to));
	flown.x += way.x * step;
	flown.y += way.y * step;
	if (far(flown, to) > FLIGHT.touches) return;
	if (prey === null) {
		feats.flown = null;
		game.emit("caught", hero);
		return;
	}
	flown.struck.push(prey.id);
	let hit = { damage: "slash", direction: way, power: flown.power * flies.share } as const;
	hurt(game, prey, hit, flies.stun);
}

/** Advances what the shields that strike back have under way. */
export function stepRetorts(game: Game, seconds: number): void {
	let feats = featsOf(game.hero);
	feats.bash = Math.max(0, feats.bash - seconds);
	if (feats.stored > 0 && powerWith(game.progress.gear, "hoards") === null) feats.stored = 0;
	if (game.hero.action.kind === "fallen") {
		feats.flown = null;
		return;
	}
	scream(game);
	burnAround(game, seconds);
	fly(game, seconds);
}

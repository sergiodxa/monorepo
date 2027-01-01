/**
 * What the character does with the buttons: the chain of each hand and its charged attack, the guard,
 * the roll, running and drinking. Every action checks the stamina it needs before it starts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { GrowthEffects } from "./growth/effects";
import type { Controls, Hand, Hero, HeroAction, Vector } from "./types";
import type { Following } from "./weapons/link";
import type { Blow, Draw, Edge, Fighting, Melee } from "./weapons/moves";

import {
	BUFFER,
	CHAIN_WINDOW,
	COMBO,
	DODGE,
	DRINK_TIME,
	FALL_TIME,
	LINK,
	LUNGE,
	MANA_POTION,
	PAIR,
	SPEED,
	STAMINA,
	STAMINA_COST,
	STAMINA_POTION,
	STONE,
	WOUNDS,
} from "./balance";
import { countOf, isPotion, spendItem } from "./belt";
import { directionTo, FACINGS, facingOf, inArc, inLane } from "./combat";
import { WEAPON_DAMAGE } from "./damage";
import { isAwake, isBeaten, isCovered } from "./foes/state";
import { hitBack } from "./foes/throws";
import { isBurdened } from "./gear";
import { HANDS } from "./items";
import { rhythmOf } from "./magic/branches/body/fight";
import { leaveTrace } from "./magic/branches/runes/craft";
import { shoveAside } from "./mounts/aid";
import { TRAITS } from "./mounts/balance";
import { canGallop, gallop, getOff, payLeap, riddenBy, ridingSpeed } from "./mounts/riding";
import { move } from "./movement";
import {
	featsOf,
	isBlowFree,
	isPotionKept,
	isRollFree,
	noteRun,
	pouring,
	repay,
} from "./named/feats";
import { stepRam } from "./named/mythic-shields";
import { happen, powerOfPiece } from "./named/named";
import { bashWith } from "./named/retorts";
import { powerWith as powerInUse } from "./named/using";
import { HOUNDED } from "./sets/balance";
import { touchDetail } from "./styles/detail";
import { aimBow, loose } from "./weapons/bow";
import { advance, isFinisher, stepFor } from "./weapons/chain";
import { isAway } from "./weapons/disc";
import { effectsOfHit } from "./weapons/effects";
import { blowOf, guardHand, hasPair, heldIn, powerWith, timeOf } from "./weapons/hands";
import { followingOf, openLink } from "./weapons/link";
import { drawn, isShooting, MOVES, SHOTS } from "./weapons/moves";

/** Which buttons went down in this step. */
export interface Presses {
	right: boolean;
	left: boolean;
	dodge: boolean;
	item: boolean;
	/** The slot of the spell whose button went down; missing or -1 for none. */
	spell?: number;
}

/**
 * How long the belt's button is remembered. It is longer than for the rest, and stops counting while
 * the character is busy, so a potion asked for in the middle of any swing is drunk after it.
 */
const ITEM_BUFFER = 0.5;

/** A short step in heavy armor, against the time of a roll in light armor. */
const SHORT_STEP = 0.75;

/** Pixels between two sounds of a step. */
const STRIDE = 22;

/** Seconds a sling takes to go around the head. */
export const TURN = 0.24;

/** What the character can be doing while a link waits: ending the finisher, or nothing since. */
const LINKABLE: ReadonlySet<HeroAction["kind"]> = new Set(["swing", "charge", "free"] as const);

/** Whether the character is on its feet and free to start something new. */
function isFree(hero: Hero): boolean {
	return hero.action.kind === "free";
}

/** Pays for an action, or answers false and says so when there is not enough stamina. */
function spend(game: Game, amount: number): boolean {
	let { hero } = game;
	let cost = amount * game.effects.cost;
	if (hero.stamina < cost) {
		game.emit("tired", hero);
		hero.combo = { hits: 0, time: 0 };
		return false;
	}
	hero.stamina -= cost;
	hero.breath = STAMINA.delay;
	return true;
}

/** Whether nothing solid enough to hit stands right in front, so a step forward has room. */
function hasRoom({ hero, room }: Game, arc: number): boolean {
	let ahead = { facing: hero.facing, reach: LUNGE.stop, arc };
	return !room.foes.some((foe) => inArc(hero, foe, ahead));
}

/** Carries the character forward with a hit, for the first part of it. */
function lunge(game: Game, blow: Blow, share: number, seconds: number): void {
	if (share >= LUNGE.share || !hasRoom(game, blow.arc) || riddenBy(game.hero) !== null) return;
	let front = game.hero.aim ?? FACINGS[game.hero.facing];
	let distance = (blow.lunge ?? LUNGE.speed) * seconds;
	move(game.room, game.hero, { x: front.x * distance, y: front.y * distance });
}

/**
 * Points a thrust: at the closest foe in front within its reach, so a line as thin as a spear's lands
 * on a foe that stands a little to one side. Blows with an arc go where the character looks.
 */
function aimThrust({ hero, room }: Game, { lane, reach }: Blow): void {
	if (lane === undefined) return;
	let ahead = { facing: hero.facing, reach: reach + lane, arc: Math.PI / 4 };
	let distanceTo = (foe: Vector) => Math.hypot(foe.x - hero.x, foe.y - hero.y);
	let [closest] = room.foes
		.filter((foe) => inArc(hero, foe, ahead))
		.sort((a, b) => distanceTo(a) - distanceTo(b));
	hero.aim = closest === undefined ? FACINGS[hero.facing] : directionTo(hero, closest);
}

/** Turns the character to where the player is pointing, if anywhere. */
function turn(hero: Hero, { move: { x, y } }: Controls): void {
	if (x !== 0 || y !== 0) hero.facing = facingOf({ x, y });
}

/** The chain as a hit finds it. From a saddle it begins again in place of its last blow, which needs both feet. */
function chainFor(hero: Hero, kept: Hand, weapon: Fighting): Hero["chain"] {
	let { chain } = hero;
	if (riddenBy(hero) === null || isShooting(weapon)) return chain;
	let step = stepFor(chain, kept, weapon);
	return step > 0 && isFinisher(weapon, step) ? { right: 0, left: 0, time: 0 } : chain;
}

/** Starts a hand's next hit toward where the player is pointing, or begins to draw what shoots. */
function startSwing(game: Game, controls: Controls, hand: Hand): void {
	let { hero } = game;
	let held = heldIn(game.progress.gear, hand);
	if (held === null || isAway(game, hand)) return;
	let { isHeavy, kept, weapon } = held;
	let chain = chainFor(hero, kept, weapon);
	let step = stepFor(chain, kept, weapon);
	let struck = new Set<number>();
	let action = { kind: "swing", time: 0, step, struck, hand, weapon, isHeavy } as const;
	let blow = blowOf(action);
	let whole = isShooting(weapon)
		? SHOTS[weapon][isHeavy ? "heavy" : "chain"][step]!.cost
		: (blow?.cost ?? 0);
	let cost = whole * rhythmOf(game, action).cost;
	if (isHeavy && isBlowFree(game, hand)) cost = 0;
	if (!game.running) featsOf(hero).ran = 0;
	if (!spend(game, hasPair(game.progress.gear) ? cost * PAIR.stamina : cost)) return;
	hero.link = null;
	hero.rushed = false;
	turn(hero, controls);
	if (isShooting(weapon)) {
		if (hero.chain.time <= 0) hero.chain = { right: 0, left: 0, time: 0 };
		hero.action = { kind: "charge", time: 0, hand, weapon, isHeavy };
		game.emit("drawn", hero);
		return;
	}
	hero.action = action;
	game.swings++;
	hero.aim = null;
	if (blow !== null) aimThrust(game, blow);
	hero.chain = advance(chain, kept, weapon);
	game.emit("swing", hero);
}

/** Whether a foe that sees the character is close enough to follow their roll. */
function isHounded({ hero, room }: Game): boolean {
	return room.foes.some(
		(foe) =>
			!isBeaten(foe) && isAwake(foe) && Math.hypot(foe.x - hero.x, foe.y - hero.y) <= HOUNDED,
	);
}

/**
 * Pays for a dodge. A mount does it with its own bar; one without enough walks on in the calm, and with a
 * foe awake the character rolls off it with their own stamina.
 */
function payDodge(game: Game): boolean {
	let mount = riddenBy(game.hero);
	if (mount !== null) {
		if (payLeap(mount)) return true;
		if (game.isCalm) {
			game.emit("mount-tired", game.hero);
			return false;
		}
	}
	let cost = isRollFree(game) ? 0 : STAMINA_COST.dodge * game.effects.rollCost;
	if (!spend(game, cost)) return false;
	if (mount !== null) getOff(game);
	return true;
}

/** Whether the button of the roll lunges now, with the shield that does it raised. */
function canRam({ hero, progress }: Game, controls: Controls): boolean {
	let hand = guardHand(progress.gear);
	let isRaised = hand !== null && controls[hand] && riddenBy(hero) === null;
	return isRaised && powerInUse(progress.gear, "rams") !== null;
}

/** Lunges ahead behind the shield. */
function ram(game: Game): void {
	let { hero, progress } = game;
	let rams = powerInUse(progress.gear, "rams");
	if (rams === null || !spend(game, rams.cost)) return;
	hero.action = { kind: "ram", time: 0, direction: FACINGS[hero.facing], struck: new Set() };
	game.emit("rammed", hero);
}

/** Starts a dodge in the direction held, or straight ahead. It gives the combo time to go on. */
function startDodge(game: Game, controls: Controls): void {
	let { hero } = game;
	if (!payDodge(game)) return;
	let { x, y } = controls.move;
	let length = Math.hypot(x, y);
	let direction = length > 0 ? { x: x / length, y: y / length } : FACINGS[hero.facing];
	hero.facing = facingOf(direction);
	hero.action = { kind: "dodge", time: 0, direction, evaded: false };
	if (hero.combo.hits > 0) hero.combo.time = Math.max(hero.combo.time, COMBO.window);
	leaveTrace(game);
	if (isHounded(game)) happen(game, "roll");
	game.emit("dodge", hero);
}

/**
 * Hits the foes a blow is passing over that this action has not hit yet, the closest first. A hit
 * travels from the character to the foe, so what a shield covers depends on where the character stands.
 */
function cut(game: Game, action: HeroAction & { kind: "swing" | "spin" }, blow: Blow): void {
	let { hero, progress, room } = game;
	let { hand, struck } = action;
	let left = (blow.targets ?? Infinity) - struck.size;
	let { facing } = hero;
	let { arc, lane } = blow;
	let item = heldIn(progress.gear, hand)?.item;
	let reach = blow.reach * (powerOfPiece(item).reach ?? 1) * rhythmOf(game, action).reach;
	let properties = item?.properties;
	let effects = effectsOfHit(blow.effects, properties);
	let front = hero.aim ?? FACINGS[facing];
	let covers = (at: Vector) =>
		lane === undefined
			? inArc(hero, at, { facing, reach, arc })
			: inLane(hero, at, { front, reach, lane });
	hitBack(game, covers, front);
	touchDetail(game, { covers, damage: WEAPON_DAMAGE[action.weapon], isFoe: false });
	let touched = room.foes
		.filter((foe) => !struck.has(foe.id))
		.filter((foe) => isCovered(foe, covers))
		.map((foe) => ({ foe, distance: Math.hypot(foe.x - hero.x, foe.y - hero.y) }))
		.sort((a, b) => a.distance - b.distance);
	let reached = touched.slice(0, Math.max(0, left));
	for (let { foe } of reached) struck.add(foe.id);
	let swept = { reached: struck.size, swing: game.swings };
	for (let { foe } of reached) {
		let power = powerWith(game, hand, blow.power);
		let held = action.kind === "spin" ? hero.held : 0;
		game.strikeFoe(foe, {
			power,
			direction: directionTo(hero, foe),
			hand,
			effects,
			held,
			...swept,
		});
	}
}

/** The speed the character walks at while doing something, before agility. It is zero while the keys aim. */
function speedDuring({ aim, hero }: Pick<Game, "aim" | "hero">, running: boolean): number {
	let mount = riddenBy(hero);
	if (mount !== null) {
		let isAiming = hero.action.kind === "charge" && aim.bow.isStill;
		return isAiming ? 0 : ridingSpeed(mount, hero, running);
	}
	switch (hero.action.kind) {
		case "free":
			if (hero.guard !== null) return SPEED.block;
			return running ? SPEED.run : SPEED.walk;
		case "swing":
			return SPEED.swing;
		case "charge":
			return isShooting(hero.action.weapon) && aim.bow.isStill ? 0 : SPEED.charge;
		case "drink":
			return SPEED.drink;
		default:
			return 0;
	}
}

/** Walks, runs or backs away, turning only when no shield, blade or charge holds the facing. */
function walk(game: Game, controls: Controls, seconds: number): void {
	let { hero } = game;
	let wants = controls.move.x !== 0 || controls.move.y !== 0;
	let limit = game.magic.speed;
	let mount = riddenBy(hero);
	let hasBreath = mount === null ? hero.stamina > 0 : canGallop(mount);
	let running =
		wants &&
		controls.run &&
		isFree(hero) &&
		hero.guard === null &&
		(hasBreath || game.runsFreely) &&
		limit === null;
	let base = speedDuring(game, running);
	let { cost, runCost, speed: pace } = game.effects;
	let speed = (limit === null ? base : Math.min(base, limit)) * pace;
	game.running = running;
	hero.moving = wants && speed > 0;
	noteRun(game, hero.moving ? speed * seconds : 0);
	let turns = (isFree(hero) || hero.action.kind === "drink") && hero.guard === null;
	let { stick } = game.aim;
	if (game.magic.chant !== null && stick !== null) hero.facing = facingOf(stick);
	else if (turns && hero.moving) hero.facing = facingOf(controls.move);
	if (!hero.moving) return;
	if (running && !game.runsFreely && mount !== null) gallop(game, mount, seconds);
	else if (running && !game.runsFreely) {
		hero.stamina = Math.max(0, hero.stamina - STAMINA_COST.run * cost * runCost * seconds);
		hero.breath = STAMINA.delay;
	}
	let before = Math.floor(hero.walked / STRIDE);
	let by = { x: controls.move.x * speed * seconds, y: controls.move.y * speed * seconds };
	hero.walked += Math.hypot(by.x, by.y);
	if (Math.floor(hero.walked / STRIDE) !== before) game.emit("step", hero);
	move(game.room, hero, by);
}

/** The moment of a hit from which the next one can start, sooner for the other hand of a pair. */
function followsAt({ from, to }: Edge, isOther: boolean): number {
	return isOther ? from + (to - from) * PAIR.follow : to;
}

/**
 * Lets a hit play out. Either hand's next one can start early, and holding the button begins a charge,
 * or draws again what shoots, unless the hand raises a guard or another press is waiting.
 */
function swing(
	game: Game,
	action: HeroAction & { kind: "swing" },
	controls: Controls,
	seconds: number,
): void {
	let { hero } = game;
	let blow = blowOf(action);
	let share = action.time / timeOf(action);
	openLink(game, action, seconds);
	if (blow !== null) {
		lunge(game, blow, share, seconds);
		if (share >= blow.edge.from && share <= blow.edge.to) cut(game, action, blow);
	}
	let waits = hero.buffer?.press;
	let strikes = waits === "right" || waits === "left";
	let isOther = strikes && waits !== action.hand && hasPair(game.progress.gear);
	let chained = blow !== null && strikes && (isOther || !isFinisher(action.weapon, action.step));
	if (share < 1 && !(chained && share >= followsAt(blow!.edge, isOther))) return;
	hero.chain.time = CHAIN_WINDOW;
	hero.action = { kind: "free" };
	let { hand, isHeavy, weapon } = action;
	let isGuard = guardHand(game.progress.gear) === hand;
	if (!controls[hand] || chained || waits !== undefined || isGuard) return;
	if (isShooting(weapon)) startSwing(game, controls, hand);
	else if (riddenBy(hero) === null)
		hero.action = { kind: "charge", time: 0, hand, weapon, isHeavy };
}

/**
 * Draws what shoots for as long as the button is held, and lets it go after at least a tap. A finger
 * back on the button it aims from puts the shot away instead.
 */
function draw(
	game: Game,
	action: HeroAction & { kind: "charge" },
	controls: Controls,
	seconds: number,
): void {
	let { hero } = game;
	let shot = drawOf(game, action);
	hero.breath = Math.max(hero.breath, STAMINA.delay);
	let { bow } = game.aim;
	let isHeld = controls[action.hand];
	if (action.time <= seconds) bow.begin();
	if (!isHeld && (bow.isDropped || controls.cancel === true)) {
		hero.action = { kind: "free" };
		return;
	}
	aimBow(game, controls, isHeld ? seconds : 0);
	let { least, full } = shot.time;
	turnAround(game, action, seconds);
	steady(hero, action.time >= full, bow.isStill || isAtRest(controls), seconds);
	if (action.time >= full && action.time - seconds < full) game.emit("charged", hero);
	if (isHeld || action.time < least) return;
	let step = stepOfDraw(game, action);
	loose(game, action, shot, drawn(shot, action.time));
	if (action.time >= full) {
		let power = powerWith(game, action.hand, shot.power.full);
		happen(game, "charged", { power, way: hero.aim ?? FACINGS[hero.facing] });
	}
	hero.action = { ...action, kind: "swing", time: 0, step, struck: new Set() };
	let { hand, weapon } = action;
	let { kept = hand } = heldIn(game.progress.gear, hand) ?? {};
	hero.chain = advance({ ...hero.chain, time: 1 }, kept, weapon);
	game.emit("loosed", hero);
}

/** The shot of the chain being drawn; the chain waits for as long as the button is held. */
function stepOfDraw(
	{ hero, progress }: Game,
	{ hand, weapon }: HeroAction & { kind: "charge" },
): number {
	let { kept = hand } = heldIn(progress.gear, hand) ?? {};
	return stepFor({ ...hero.chain, time: 1 }, kept, weapon);
}

/** The numbers of the shot being drawn. */
function drawOf(game: Game, action: HeroAction & { kind: "charge" }): Draw {
	let shots = SHOTS[isShooting(action.weapon) ? action.weapon : "bow"];
	return shots[action.isHeavy ? "heavy" : "chain"][stepOfDraw(game, action)]!;
}

/** Lets each turn of a sling over the head be heard, from the end of a quick throw on. */
function turnAround(
	game: Game,
	{ time, weapon }: HeroAction & { kind: "charge" },
	seconds: number,
): void {
	if (weapon !== "sling") return;
	if (Math.floor(time / TURN) > Math.floor((time - seconds) / TURN))
		game.emit("whirled", game.hero);
}

/** Whether nothing asks the character to move. */
function isAtRest({ move: { x, y } }: Controls): boolean {
	return x === 0 && y === 0;
}

/** Counts how long a full charge is held without moving; any step starts it over. */
function steady(hero: Hero, isFull: boolean, isStill: boolean, seconds: number): void {
	hero.held = isFull && isStill ? hero.held + seconds : 0;
}

/** Waits for the button to be released, and lets the charged attack go if it was held long enough. */
function hold(
	game: Game,
	action: HeroAction & { kind: "charge" },
	controls: Controls,
	seconds: number,
): void {
	let { hero } = game;
	let { hand, weapon } = action;
	if (isShooting(weapon)) return draw(game, action, controls, seconds);
	let { charged } = MOVES[weapon];
	let ready = action.time >= charged.hold;
	steady(hero, ready, isAtRest(controls), seconds);
	if (ready && action.time - seconds < charged.hold) game.emit("charged", hero);
	if (controls[hand]) return;
	hero.action = { kind: "free" };
	if (ready) unleash(game, hand, weapon);
}

/** Lets a charged attack go, if there is stamina for it. */
function unleash(game: Game, hand: Hand, weapon: Melee): boolean {
	let { hero } = game;
	let { charged } = MOVES[weapon];
	let action = { kind: "spin", time: 0, struck: new Set<number>(), hand, weapon } as const;
	let cost = isBlowFree(game, hand) ? 0 : charged.cost * rhythmOf(game, action).cost;
	if (!spend(game, cost)) return false;
	hero.action = action;
	game.swings++;
	aimThrust(game, charged);
	happen(game, "charged", {
		power: powerWith(game, hand, charged.power),
		way: hero.aim ?? FACINGS[hero.facing],
	});
	game.emit("spin", hero);
	return true;
}

/** Begins a heavy hit with its weapon already raised, or a shot already drawn. */
function goOnHeavy(game: Game, controls: Controls, hand: Hand): boolean {
	let { hero } = game;
	let before = hero.action;
	startSwing(game, controls, hand);
	let { action } = hero;
	if (action === before) return false;
	if (action.kind === "swing") action.time = timeOf(action) * (blowOf(action)?.edge.from ?? 0);
	if (action.kind !== "charge") return true;
	action.time = drawOf(game, action).time.full;
	game.aim.bow.begin();
	return true;
}

/** Links what a hand's button goes on to, answering whether there was stamina for it. */
function linkHand(game: Game, controls: Controls, { hand, kind, weapon }: Following): boolean {
	if (kind === "heavy" || isShooting(weapon)) return goOnHeavy(game, controls, hand);
	turn(game.hero, controls);
	return unleash(game, hand, weapon);
}

/** Links a spell: the character is free for it at once, and part of its chant is already said. */
function linkSpell({ hero, magic, progress }: Game, controls: Controls, slot: number): boolean {
	let guard = guardHand(progress.gear);
	if ((guard !== null && controls[guard]) || !magic.canBegin(slot)) return false;
	hero.action = { kind: "free" };
	magic.lead(LINK.chant);
	return true;
}

/**
 * Goes straight on from a finisher with what is pressed while its weapon flashes. The first press takes
 * the only chance there is, and one that comes before the flash leaves the finisher without it. From a saddle
 * the charged attacks of blades stay out of reach, so their press is an ordinary hit.
 */
function follow(game: Game, controls: Controls, presses: Presses): void {
	let { hero } = game;
	let { gear } = game.progress;
	let { spell = -1 } = presses;
	let hand = HANDS.find((one) => presses[one] && heldIn(gear, one) !== null);
	if (hand === undefined && spell === -1) return;
	if (!hero.link) {
		hero.rushed = true;
		return;
	}
	hero.link = null;
	let following = hand === undefined ? null : followingOf(gear, hand);
	let isGrounded = following?.kind === "charged" && !isShooting(following.weapon);
	if (hand !== undefined && (following === null || (isGrounded && riddenBy(hero) !== null))) return;
	let isLinked =
		following === null ? linkSpell(game, controls, spell) : linkHand(game, controls, following);
	if (isLinked || following !== null) hero.buffer = null;
	if (isLinked) game.emit("linked", hero);
}

/** Plays a charged attack out. */
function release(game: Game, action: HeroAction & { kind: "spin" }, seconds: number): void {
	if (isShooting(action.weapon)) return;
	let { charged } = MOVES[action.weapon];
	let share = action.time / charged.time;
	if (charged.lunge !== 0) lunge(game, charged, share, seconds);
	if (share >= charged.edge.from && share <= charged.edge.to) cut(game, action, charged);
	if (share >= 1) game.hero.action = { kind: "free" };
}

/** Drinks to the end, which is when the potion does what it is for and leaves the belt. */
function drink(game: Game, action: HeroAction & { kind: "drink" }): void {
	let { hero } = game;
	let { potion } = action;
	if (action.time < DRINK_TIME[potion]) return;
	if (!isPotionKept(game)) spendItem(game.progress.belt, potion);
	if (potion === "potion") hero.wounds = Math.max(0, hero.wounds - 1);
	if (potion === "mana") game.magic.restore(game.magicStats.mana * MANA_POTION.share);
	if (potion === "stamina") {
		hero.stamina = game.effects.stamina;
		hero.tireless = STAMINA_POTION.lasts;
	}
	hero.action = { kind: "free" };
	game.emit("drank", hero, { potion });
}

/** Whether the item chosen on the belt would do anything now. */
function canUseBelt({ hero, magic, magicStats, place, progress }: Game): boolean {
	let { belt } = progress;
	if (countOf(belt, belt.selected) <= 0) return false;
	switch (belt.selected) {
		case "potion":
			return hero.wounds > 0 && hero.wounds < WOUNDS;
		case "mana":
			return magic.mana < magicStats.mana;
		case "stamina":
			return true;
		case "stone":
			return place === "floor";
	}
}

/** Uses the item chosen on the belt: a potion to drink, or the stone to leave the dungeon. */
function useBelt(game: Game): void {
	let { hero, progress } = game;
	if (!canUseBelt(game)) return;
	let { selected } = progress.belt;
	if (isPotion(selected)) {
		hero.action = { kind: "drink", time: 0, potion: selected };
		return;
	}
	hero.action = { kind: "recall", time: 0 };
	game.emit("recalling", hero, { count: game.greatFinds.length });
}

/** Seconds a dodge lasts: a roll in light armor, or a short step in heavy armor. */
export function dodgeTime({ progress }: Pick<Game, "progress">): number {
	return DODGE.time * (isBurdened(progress.gear) ? SHORT_STEP : 1);
}

/** How fast the character's skills play an action, against its usual time. */
function paceWith(
	{ draw: drawing, drink: drinking, swing: swinging }: GrowthEffects,
	action: HeroAction,
): number {
	if (action.kind === "drink") return 1 / drinking;
	if (action.kind !== "swing" && action.kind !== "spin" && action.kind !== "charge") return 1;
	if (isShooting(action.weapon)) return drawing;
	return action.kind === "charge" ? 1 : swinging;
}

/** Plays out whatever the character is in the middle of. */
function continueAction(game: Game, controls: Controls, step: number): void {
	let { hero } = game;
	let { action } = hero;
	if (action.kind === "free") return;
	let seconds = step * paceWith(game.effects, action) * rhythmOf(game, action).pace;
	if (action.kind === "drink" && hero.guard !== null) seconds *= pouring(game) ?? 1;
	action.time += seconds;
	switch (action.kind) {
		case "swing":
			swing(game, action, controls, seconds);
			break;
		case "charge":
			hold(game, action, controls, seconds);
			break;
		case "spin":
			release(game, action, seconds);
			break;
		case "dodge": {
			let { roll, speed } = game.effects;
			let mount = riddenBy(hero);
			let leap = mount === null ? 1 : TRAITS[mount.kind].leap;
			let distance = DODGE.speed * leap * speed * roll * game.conditions.slide * seconds;
			let by: Vector = { x: action.direction.x * distance, y: action.direction.y * distance };
			move(game.room, hero, by);
			shoveAside(game, action);
			hero.rolled = 0;
			if (action.time < dodgeTime(game)) break;
			hero.action = { kind: "free" };
			happen(game, "landing", { power: powerWith(game, "right", 1) });
			break;
		}
		case "ram":
			stepRam(game, action, seconds);
			break;
		case "drink":
			drink(game, action);
			break;
		case "recall":
			if (action.time >= STONE.time) game.recall();
			break;
		case "stagger":
			if (action.time >= action.length) hero.action = { kind: "free" };
			break;
		case "fallen":
			if (action.time >= FALL_TIME) game.rescue();
			break;
	}
}

/** Starts whatever was just pressed, or pressed a moment ago while busy. */
function startAction(game: Game, controls: Controls): void {
	let { hero } = game;
	let isRecalling = hero.action.kind === "recall";
	let busyArms = hero.action.kind === "charge" || hero.action.kind === "drink" || isRecalling;
	if (hero.buffer?.press === "dodge" && (isFree(hero) || busyArms)) {
		hero.buffer = null;
		if (canRam(game, controls)) ram(game);
		else startDodge(game, controls);
		if (isRecalling && hero.action.kind === "dodge") game.emit("interrupted", hero);
		return;
	}
	if (!isFree(hero)) return;
	let press = hero.buffer?.press;
	if (press === undefined || press === "dodge") return;
	if (press !== "item" && isAway(game, press)) return;
	hero.buffer = null;
	if (press === "item") useBelt(game);
	else startSwing(game, controls, press);
}

/** Readies again what has just come back to a hand whose button is still held. */
function goOnThrowing(game: Game, controls: Controls): void {
	let { hero } = game;
	let { caught } = hero;
	if (caught === undefined) return;
	if (controls[caught] && !isFree(hero)) return;
	hero.caught = undefined;
	if (controls[caught]) startSwing(game, controls, caught);
}

/** Counts down everything that fades with time, and recovers stamina once the character breathes. */
function recover(game: Game, seconds: number): void {
	let { hero } = game;
	hero.safe = Math.max(0, hero.safe - seconds);
	hero.breath = Math.max(0, hero.breath - seconds);
	if (!HANDS.some((hand) => isAway(game, hand)))
		hero.chain.time = Math.max(0, hero.chain.time - seconds);
	if (hero.evaded !== null) hero.evaded += seconds;
	if (hero.rolled !== undefined) hero.rolled += seconds;
	hero.tireless = Math.max(0, (hero.tireless ?? 0) - seconds);
	hero.primed = Math.max(0, (hero.primed ?? 0) - seconds);
	hero.unguarded = Math.max(0, (hero.unguarded ?? 0) - seconds);
	hero.rooted = Math.max(0, (hero.rooted ?? 0) - seconds);
	hero.ebbing = Math.max(0, (hero.ebbing ?? 0) - seconds);
	if (hero.link && (hero.link.time -= seconds) <= 0) hero.link = null;
	if (hero.combo.hits > 0) {
		hero.combo.time -= seconds;
		if (hero.combo.time <= 0) hero.combo = { hits: 0, time: 0 };
	}
	if (hero.buffer !== null && (hero.buffer.press !== "item" || isFree(hero))) {
		hero.buffer.time -= seconds;
		if (hero.buffer.time <= 0) hero.buffer = null;
	}
	if (hero.breath > 0) return;
	let held = hero.guard === null ? 1 : 0.35;
	let { recovery, stamina } = game.effects;
	hero.stamina = Math.min(stamina, hero.stamina + STAMINA.perSecond * recovery * held * seconds);
}

/**
 * Keeps what was just pressed until the character is free. A dodge takes the place of anything, and an
 * item that would do something keeps its place while the attack is pressed over and over.
 */
function remember(game: Game, presses: Presses): void {
	let { hero } = game;
	let drinks = hero.buffer?.press === "item";
	let { gear } = game.progress;
	let strikes = HANDS.find((hand) => presses[hand] && heldIn(gear, hand) !== null);
	if (strikes !== undefined && !drinks) hero.buffer = { press: strikes, time: BUFFER };
	if (presses.item && canUseBelt(game)) hero.buffer = { press: "item", time: ITEM_BUFFER };
	if (presses.dodge) hero.buffer = { press: "dodge", time: BUFFER };
}

/** What takes the character from where they stand. */
const MOVING: ReadonlySet<HeroAction["kind"]> = new Set(["dodge", "ram", "stagger"] as const);

/** Whether the character holds their ground: an attack keeps it, and a step, a roll or a stagger loses it. */
function isStanding({ action, moving }: Hero): boolean {
	if (action.kind === "swing" || action.kind === "spin") return true;
	return !moving && !MOVING.has(action.kind);
}

/** Moves the character along with whatever drags them, until it lets go or a wall stops them. */
function beDragged({ hero, room }: Game, seconds: number): void {
	if (hero.dragged === undefined) return;
	let { left, way } = hero.dragged;
	let time = Math.min(left, seconds);
	move(room, hero, { x: way.x * time, y: way.y * time });
	hero.dragged.left -= time;
	if (hero.dragged.left <= 0 || hero.action.kind === "fallen") delete hero.dragged;
}

/** Spends the press of a weapon on a blow with the shield, when a block has just earned one. */
function bash(game: Game, presses: Presses): void {
	let guard = guardHand(game.progress.gear);
	let hand = HANDS.find((one) => one !== guard && presses[one]);
	if (guard !== null && hand !== undefined && bashWith(game, hand)) presses[hand] = false;
}

/** Advances the character by one step. */
export function stepHero(game: Game, controls: Controls, presses: Presses, seconds: number): void {
	let { hero } = game;
	recover(game, seconds);
	bash(game, presses);
	remember(game, presses);
	follow(game, controls, presses);
	continueAction(game, controls, seconds);
	if (isFree(hero)) hero.aim = null;
	startAction(game, controls);
	goOnThrowing(game, controls);
	if (!LINKABLE.has(hero.action.kind)) hero.link = null;
	let guard = guardHand(game.progress.gear);
	let sipped = hero.action.kind === "drink" && pouring(game) !== null ? hero.action.time : null;
	let pours = sipped !== null;
	let isUp = isFree(hero) || pours || hero.action.kind === "ram";
	if (guard !== null && controls[guard] && isUp && riddenBy(hero) === null) {
		if (pours && (hero.guard === null || sipped === 0)) game.emit("poured", hero);
		hero.guard = hero.guard === null ? 0 : hero.guard + seconds;
	} else hero.guard = null;
	repay(game);
	walk(game, controls, seconds);
	beDragged(game, seconds);
	hero.firm = isStanding(hero) ? (hero.firm ?? 0) + seconds : 0;
}

/**
 * What the character does with the buttons: the sword's chain and its charged turn, the shield, the
 * roll, running and drinking. Every action checks the stamina it needs before it starts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Controls, Hero, HeroAction, Vector } from "./types";

import {
	BUFFER,
	CHAIN_WINDOW,
	COMBO,
	DODGE,
	FISTS,
	FALL_TIME,
	LUNGE,
	POTION,
	SPEED,
	SPIN,
	STAMINA,
	STAMINA_COST,
	STONE,
	SWORD,
	SWINGS,
	WOUNDS,
} from "./balance";
import { directionTo, FACINGS, facingOf, inArc } from "./combat";
import { move } from "./movement";

/** Which buttons went down in this step. */
export interface Presses {
	attack: boolean;
	dodge: boolean;
	item: boolean;
}

/** The share of a hit during which the blade can touch something. */
const EDGE = { from: 0.15, to: 0.75 } as const;

/** Pixels between two sounds of a step. */
const STRIDE = 22;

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

/** The power of a hit after the sword, or the bare fists, strength and the hits that connected before it. */
function powerNow(game: Game, base: number): number {
	let hits = Math.min(COMBO.limit, game.hero.combo.hits);
	let { sword } = game.progress.gear;
	let blade = sword === null ? FISTS : SWORD[sword.material].power;
	return base * blade * game.effects.power * (1 + hits * COMBO.bonus);
}

/** Starts the chain's next hit toward where the player is pointing. */
function startSwing(game: Game, controls: Controls): void {
	let { hero } = game;
	if (!spend(game, STAMINA_COST.swing)) return;
	let { x, y } = controls.move;
	if (x !== 0 || y !== 0) hero.facing = facingOf(controls.move);
	let step = hero.chain.time > 0 ? hero.chain.step : 0;
	hero.action = { kind: "swing", time: 0, step, struck: new Set() };
	hero.chain = { step: (step + 1) % SWINGS.length, time: 0 };
	game.emit("swing", hero);
}

/** Starts a roll in the direction held, or straight ahead. */
function startDodge(game: Game, controls: Controls): void {
	let { hero } = game;
	if (!spend(game, STAMINA_COST.dodge)) return;
	let { x, y } = controls.move;
	let length = Math.hypot(x, y);
	let direction = length > 0 ? { x: x / length, y: y / length } : FACINGS[hero.facing];
	hero.facing = facingOf(direction);
	hero.action = { kind: "dodge", time: 0, direction, evaded: false };
	game.emit("dodge", hero);
}

/**
 * Hits every foe the blade is passing over that this action has not hit yet. A hit travels from the
 * character to the foe, so what a shield covers depends on where the character stands.
 */
function cut(
	game: Game,
	struck: Set<number>,
	blade: { power: number; reach: number; arc: number },
): void {
	let { hero, room } = game;
	for (let foe of room.foes) {
		if (struck.has(foe.id)) continue;
		if (!inArc(hero, foe, { ...blade, facing: hero.facing })) continue;
		struck.add(foe.id);
		game.strikeFoe(foe, { power: powerNow(game, blade.power), direction: directionTo(hero, foe) });
	}
}

/** The speed the character walks at while doing something, before agility. */
function speedDuring(hero: Hero, running: boolean): number {
	switch (hero.action.kind) {
		case "free":
			if (hero.guard !== null) return SPEED.block;
			return running ? SPEED.run : SPEED.walk;
		case "swing":
			return SPEED.swing;
		case "charge":
			return SPEED.charge;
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
	let running = wants && controls.run && isFree(hero) && hero.guard === null && hero.stamina > 0;
	let speed = speedDuring(hero, running) * game.effects.speed;
	game.running = running;
	hero.moving = wants && speed > 0;
	if (!hero.moving) return;
	if (running) {
		hero.stamina = Math.max(0, hero.stamina - STAMINA_COST.run * game.effects.cost * seconds);
		hero.breath = STAMINA.delay;
	}
	let turns = (isFree(hero) && hero.guard === null) || hero.action.kind === "drink";
	if (turns) hero.facing = facingOf(controls.move);
	let before = Math.floor(hero.walked / STRIDE);
	let by = { x: controls.move.x * speed * seconds, y: controls.move.y * speed * seconds };
	hero.walked += Math.hypot(by.x, by.y);
	if (Math.floor(hero.walked / STRIDE) !== before) game.emit("step", hero);
	move(game.room, hero, by);
}

/** Lets a hit play out; the next one can start early, and holding the button begins a charge. */
function swing(
	game: Game,
	action: HeroAction & { kind: "swing" },
	controls: Controls,
	seconds: number,
): void {
	let { hero } = game;
	let blow = SWINGS[action.step]!;
	let share = action.time / blow.time;
	let ahead = { facing: hero.facing, reach: LUNGE.stop, arc: blow.arc };
	if (share < LUNGE.share && !game.room.foes.some((foe) => inArc(hero, foe, ahead))) {
		let front = FACINGS[hero.facing];
		let distance = LUNGE.speed * seconds;
		move(game.room, hero, { x: front.x * distance, y: front.y * distance });
	}
	if (share >= EDGE.from && share <= EDGE.to) cut(game, action.struck, blow);
	let chained = hero.buffer?.press === "attack" && action.step < SWINGS.length - 1;
	if (share < 1 && !(chained && share >= EDGE.to)) return;
	hero.chain.time = CHAIN_WINDOW;
	hero.action = controls.attack && !chained ? { kind: "charge", time: 0 } : { kind: "free" };
}

/** Waits for the button to be released, and turns if it was held long enough. */
function hold(
	game: Game,
	action: HeroAction & { kind: "charge" },
	controls: Controls,
	seconds: number,
): void {
	let { hero } = game;
	let ready = action.time >= SPIN.hold;
	if (ready && action.time - seconds < SPIN.hold) game.emit("charged", hero);
	if (controls.attack) return;
	hero.action = { kind: "free" };
	if (!ready || !spend(game, STAMINA_COST.spin)) return;
	hero.action = { kind: "spin", time: 0, struck: new Set() };
	game.emit("spin", hero);
}

/** Drinks to the end, which is when the potion treats a wound. */
function drink(game: Game, action: HeroAction & { kind: "drink" }): void {
	let { hero } = game;
	if (action.time < POTION.time) return;
	game.progress.belt.potions--;
	hero.wounds = Math.max(0, hero.wounds - 1);
	hero.action = { kind: "free" };
	game.emit("drank", hero);
}

/** Uses the item chosen on the belt: a potion for a wound, or the stone to leave the dungeon. */
function useBelt(game: Game): void {
	let { hero, place, progress } = game;
	let { potions, selected, stones } = progress.belt;
	if (selected === "stone") {
		if (stones === 0 || place !== "floor") return;
		hero.action = { kind: "recall", time: 0 };
		game.emit("recalling", hero);
	} else if (potions > 0 && hero.wounds > 0 && hero.wounds < WOUNDS) {
		hero.action = { kind: "drink", time: 0 };
	}
}

/** Plays out whatever the character is in the middle of. */
function continueAction(game: Game, controls: Controls, seconds: number): void {
	let { hero } = game;
	let { action } = hero;
	if (action.kind === "free") return;
	action.time += seconds;
	switch (action.kind) {
		case "swing":
			swing(game, action, controls, seconds);
			break;
		case "charge":
			hold(game, action, controls, seconds);
			break;
		case "spin":
			cut(game, action.struck, { power: SPIN.power, reach: SPIN.reach, arc: Math.PI });
			if (action.time >= SPIN.time) hero.action = { kind: "free" };
			break;
		case "dodge": {
			let distance = DODGE.speed * game.effects.speed * game.effects.roll * seconds;
			let by: Vector = { x: action.direction.x * distance, y: action.direction.y * distance };
			move(game.room, hero, by);
			if (action.time >= DODGE.time) hero.action = { kind: "free" };
			break;
		}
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
function startAction(game: Game, controls: Controls, presses: Presses): void {
	let { hero } = game;
	let isRecalling = hero.action.kind === "recall";
	let busyArms = hero.action.kind === "charge" || hero.action.kind === "drink" || isRecalling;
	if (hero.buffer?.press === "dodge" && (isFree(hero) || busyArms)) {
		hero.buffer = null;
		startDodge(game, controls);
		if (isRecalling && hero.action.kind === "dodge") game.emit("interrupted", hero);
		return;
	}
	if (!isFree(hero)) return;
	if (hero.buffer?.press === "attack") {
		hero.buffer = null;
		startSwing(game, controls);
	} else if (presses.item) useBelt(game);
}

/** Counts down everything that fades with time, and recovers stamina once the character breathes. */
function recover(game: Game, seconds: number): void {
	let { hero } = game;
	hero.safe = Math.max(0, hero.safe - seconds);
	hero.breath = Math.max(0, hero.breath - seconds);
	hero.chain.time = Math.max(0, hero.chain.time - seconds);
	if (hero.combo.hits > 0) {
		hero.combo.time -= seconds;
		if (hero.combo.time <= 0) hero.combo = { hits: 0, time: 0 };
	}
	if (hero.buffer !== null) {
		hero.buffer.time -= seconds;
		if (hero.buffer.time <= 0) hero.buffer = null;
	}
	if (hero.breath > 0) return;
	let held = hero.guard === null ? 1 : 0.35;
	let gained = STAMINA.perSecond * game.effects.recovery * held * seconds;
	hero.stamina = Math.min(game.effects.stamina, hero.stamina + gained);
}

/** Advances the character by one step. */
export function stepHero(game: Game, controls: Controls, presses: Presses, seconds: number): void {
	let { hero } = game;
	recover(game, seconds);
	if (presses.attack) hero.buffer = { press: "attack", time: BUFFER };
	if (presses.dodge) hero.buffer = { press: "dodge", time: BUFFER };
	continueAction(game, controls, seconds);
	startAction(game, controls, presses);
	let guards = controls.block && isFree(hero) && hero.shield > 0;
	if (guards) hero.guard = hero.guard === null ? 0 : hero.guard + seconds;
	else hero.guard = null;
	walk(game, controls, seconds);
}

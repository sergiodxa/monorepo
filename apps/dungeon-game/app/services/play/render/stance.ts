/**
 * What the character does as a drawing: reads its action, its hands and its aim, and answers the body to
 * draw with the place of everything it holds. The rules set every pace, so a blade moves as it cuts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Hand, Hero, HeroAction, Vector } from "~/app/services/game/types";
import type { Fighting } from "~/app/services/game/weapons/moves";
import type { HeldWeapon, WeaponKind } from "~/resources/art/weapons";
import type { Act, Moment, Stance } from "~/resources/art/wield";

import { FACINGS } from "~/app/services/game/combat";
import { isBurdened } from "~/app/services/game/gear";
import { dodgeTime } from "~/app/services/game/hero";
import { isFinisher } from "~/app/services/game/weapons/chain";
import { blowOf, heldIn, timeOf } from "~/app/services/game/weapons/hands";
import { BOW, isTwoHanded, MOVES } from "~/app/services/game/weapons/moves";
import { GRIPS, HEAVE_FROM, stanceOf } from "~/resources/art/wield";

import { stride } from "./brush";

/** The part of drawing a bow at which its string is as far as it goes, and past it when it is let go. */
const STRING = { full: 0.45, loose: 0.9 } as const;

/** How far from the character's middle a hand turns with the sword all around. */
const AROUND = 6;

/** The weapons whose last hit is a thrust, as is their charged attack. */
const THRUSTERS: ReadonlySet<Fighting> = new Set<Fighting>(["dagger", "short-sword"]);

/** An action that strikes, or prepares to. */
export type Strike = HeroAction & { kind: "swing" | "charge" | "spin" };

/** Whether an action is one of a weapon. */
export function isStrike(action: HeroAction): action is Strike {
	return action.kind === "swing" || action.kind === "charge" || action.kind === "spin";
}

/** The weapon as the drawings know it: bare fists strike as a cestus does, with nothing in them. */
function kindOf(weapon: Fighting): WeaponKind {
	return weapon === "fists" ? "cestus" : weapon;
}

/** What the hand that does not strike holds. */
function otherHand(game: Game, hand: Hand): HeldWeapon | null {
	let { main, off } = game.progress.gear;
	let other = hand === "main" ? off : main;
	if (other?.type !== "weapon" || other.weapon === "bow" || other.weapon === "cestus") return null;
	return isTwoHanded(other.weapon) ? null : other.weapon;
}

/** How far the aim turns away from the way the character faces, in radians, clockwise. */
function tiltOf({ aim, facing }: Hero): number {
	if (aim === null) return 0;
	let front = FACINGS[facing];
	return Math.atan2(front.x * aim.y - front.y * aim.x, front.x * aim.x + front.y * aim.y);
}

/** How a hit moves its weapon. */
export function actOf(action: Strike): Act {
	let { hand, kind, weapon } = action;
	if (weapon === "bow") return "draw";
	if (weapon === "cestus" || weapon === "fists") return "punch";
	if (weapon === "spear") return "thrust";
	if (weapon === "heavy-sword") return kind === "spin" ? "slam" : "heave";
	if (weapon === "hammer") {
		if (action.kind === "charge") return "heave";
		let ends = action.kind === "spin" || isFinisher(weapon, action.step);
		let isHeavy = ends || hand === "off";
		return isHeavy ? "slam" : "heave";
	}
	if (action.kind === "swing" && !isFinisher(weapon, action.step)) return "swing";
	return THRUSTERS.has(weapon) ? "thrust" : "swing";
}

/** How far through its hit the character is, from 0 to 1, some seconds ago. */
export function shareOf(action: Strike & { kind: "swing" | "spin" }, ago = 0): number {
	let whole = 0;
	if (action.kind === "swing") whole = timeOf(action);
	else if (action.weapon !== "bow") whole = MOVES[action.weapon].charged.time;
	return whole === 0 ? 1 : Math.min(1, Math.max(0, (action.time - ago) / whole));
}

/** Whether a charge has been held long enough to give everything. */
export function isReady(hero: Hero): boolean {
	return hero.action.kind === "charge" && chargeOf(hero, hero.action) >= 1;
}

/** How charged an attack is, or how drawn the bow, from 0 to 1. */
export function chargeOf(hero: Hero, action: HeroAction & { kind: "charge" }): number {
	let { hand, time, weapon } = action;
	if (weapon !== "bow") return Math.min(1, time / MOVES[weapon].charged.hold);
	let shots = BOW[hand === "off" ? "heavy" : "chain"];
	let step = Math.min(hero.chain.step, shots.length - 1);
	return Math.min(1, time / shots[step]!.time.full);
}

/** The share of its drawing a hit is at. A heavy weapon stays raised until its edge begins to cut. */
function momentShare(action: Strike, act: Act, hero: Hero, ago: number): number {
	if (action.kind === "charge") {
		return act === "draw" ? chargeOf(hero, action) * STRING.full : 0.04;
	}
	let share = shareOf(action, ago);
	if (act === "draw") return STRING.loose;
	if (act === "thrust" && action.kind === "spin") return Math.max(0.4, share);
	let from = action.kind === "swing" ? (blowOf(action)?.edge.from ?? 0) : 0;
	if (act !== "heave" || from === 0) return share;
	if (share < from) return (share / from) * HEAVE_FROM;
	return HEAVE_FROM + ((share - from) / (1 - from)) * (1 - HEAVE_FROM);
}

/** The step a hit is drawn as: fists alternate and finish with an uppercut. */
function stepOf(action: Strike): number {
	if (action.kind !== "swing") return 0;
	if (actOf(action) !== "punch") return action.step;
	return isFinisher(action.weapon, action.step) ? 2 : action.step % 2;
}

/** The character turning once around itself with the sword out. */
function spinning(hero: Hero, action: HeroAction & { kind: "spin" }, ago: number): Stance {
	let share = shareOf(action, ago);
	let ways = ["down", "left", "up", "right"] as const;
	let facing = ways[(ways.indexOf(hero.facing) + Math.floor(share * 4)) % 4]!;
	let front = FACINGS[hero.facing];
	let turn = Math.atan2(front.y, front.x) + Math.PI / 2 + (share - 0.5) * Math.PI * 2.4;
	let place = { x: Math.sin(turn) * AROUND, y: -AROUND - Math.cos(turn) * AROUND, turn };
	let isFront = Math.cos(turn) < 0;
	let held = [{ hand: "main", from: GRIPS["long-sword"], isFront, ...place } as const];
	let body = stanceOf({ weapon: "long-sword", act: "swing", facing, share: 0.5 });
	return { ...body, held, fists: isFront ? [{ x: place.x, y: place.y }] : [] };
}

/** The character in the middle of an attack. */
function striking(game: Game, action: Strike, time: number, ago: number): Stance {
	let { hero } = game;
	if (action.kind === "spin" && action.weapon === "long-sword") return spinning(hero, action, ago);
	let act = actOf(action);
	let isBraced = action.kind === "charge" && THRUSTERS.has(action.weapon);
	let hand = isTwoHanded(action.weapon) ? "main" : action.hand;
	let moment: Moment = {
		weapon: kindOf(action.weapon),
		hand,
		off: otherHand(game, hand),
		act: isBraced ? "thrust" : act,
		facing: hero.facing,
		share: momentShare(action, act, hero, ago),
		step: stepOf(action),
		tilt: tiltOf(hero),
	};
	if (action.kind === "charge" && act === "punch") return bracing(moment);
	let stance = stanceOf(moment);
	if (!isReady(hero)) return stance;
	let shake = Math.sin(time * 60) * 0.05;
	let held = stance.held.map((one) => ({ ...one, turn: one.turn + shake }));
	return { ...stance, held };
}

/** Both fists up in front of the body. */
function bracing(moment: Moment): Stance {
	let { isMirrored, view } = stanceOf({ ...moment, act: "rest" });
	return { pose: "heave", frame: 1, view, isMirrored, held: [], fists: [], pull: "rest" };
}

/**
 * The character at this moment, or some seconds earlier in the attack it is in the middle of, which is
 * where the light behind a blade comes from. Weapons stay away wherever the game keeps them away.
 */
export function stanceFor(game: Game, time: number, ago = 0): Stance {
	let { hero, progress, weaponsAway } = game;
	let { action, facing } = hero;
	let { gear } = progress;
	if (isStrike(action)) return striking(game, action, time, ago);
	let weapon = kindOf(heldIn(gear, "main")?.weapon ?? "fists");
	let off = otherHand(game, "main");
	let moment: Moment = { weapon, off, act: "rest", facing, share: 0 };
	if (hero.moving) moment.stride = stride(hero.walked);
	if (hero.guard !== null && gear.off?.type !== "shield") return bracing(moment);
	let isRolling = action.kind === "dodge" && !isBurdened(gear);
	if (action.kind === "dodge") moment.stride = action.time * 2 < dodgeTime(game) ? 1 : 3;
	let stance = stanceOf(moment);
	if (weaponsAway || isRolling || action.kind === "fallen" || hero.guard !== null) {
		stance = { ...stance, held: [], fists: [] };
	}
	if (isRolling) return { ...stance, pose: "roll", frame: 0 };
	let waits = action.kind === "drink" || action.kind === "recall";
	if (waits || (hero.guard !== null && !hero.moving)) return { ...stance, pose: "guard", frame: 0 };
	return stance;
}

/** Where the lower edge of the shield goes, from the feet, and whether it is in front of the body. */
export function shieldPlace(
	{ action, facing, guard }: Hero,
	{ frame, pose }: Stance,
): (Vector & { isFront: boolean }) | null {
	if (pose === "roll" || action.kind === "fallen") return null;
	let { x, y } = FACINGS[facing];
	let isFront = facing === "down" || facing === "left";
	if (guard !== null) {
		let push = (guard < 0.08 ? 9 : 7) + (facing === "right" ? 2 : 0);
		return { x: x * push, y: -3 + y * (push - 5), isFront };
	}
	if (isStrike(action)) {
		let places = { down: [7.5, -4], right: [-5, -4], up: [-7.5, -5], left: [5, -4] } as const;
		let [across, down] = places[facing];
		return { x: across, y: down, isFront: facing === "down" };
	}
	let bob = pose === "walk" && frame % 2 === 1 ? 1 : 0;
	let places = { down: [6, -5], right: [-4, -4], up: [-6, -5], left: [-1, -4] } as const;
	let [across, down] = places[facing];
	return { x: across, y: down + bob, isFront };
}

/**
 * What the character does as a drawing: reads its action, its hands and its aim, and answers the body to
 * draw with the place of everything it holds. The rules set every pace, so a blade moves as it cuts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Facing, Gear, Hand, Hero, HeroAction, Vector } from "~/app/services/game/types";
import type { Fighting } from "~/app/services/game/weapons/moves";
import type { Finish } from "~/resources/art/finish";
import type { HeldWeapon, WeaponKind } from "~/resources/art/weapons";
import type { Act, Moment, Stance } from "~/resources/art/wield";

import { FACINGS } from "~/app/services/game/combat";
import { isBurdened, otherHand, shieldHand, twoHanderOf, weaponIn } from "~/app/services/game/gear";
import { dodgeTime, TURN } from "~/app/services/game/hero";
import { riddenBy } from "~/app/services/game/mounts/riding";
import { isFinisher } from "~/app/services/game/weapons/chain";
import { isAway } from "~/app/services/game/weapons/disc";
import { blowOf, timeOf } from "~/app/services/game/weapons/hands";
import { isShooting, isTwoHanded, MOVES, SHOTS } from "~/app/services/game/weapons/moves";
import { GRIPS, HEAVE_FROM, stanceOf } from "~/resources/art/wield";

import { stride } from "./brush";

/** The part of drawing a bow at which its string is as far as it goes, and past it when it is let go. */
const STRING = { full: 0.45, loose: 0.9 } as const;

/** The part of a swing played once a stone or a disc is gone: its end, loose before the character. */
const HURLED = { from: 0.45, to: 0.8 } as const;

/** How far from the character's middle a hand turns with the sword all around. */
const AROUND = 6;

/** The weapons whose last hit is a thrust, as is their charged attack. */
const THRUSTERS: ReadonlySet<Fighting> = new Set<Fighting>(["dagger", "short-sword"]);

/** How each weapon ends its chain. A thrust or a punch is over too soon for more frames to be seen. */
const FINISHES: Readonly<Partial<Record<Fighting, Finish>>> = {
	"long-sword": "slash",
	scepter: "slash",
	"heavy-sword": "sweep",
	staff: "sweep",
	hammer: "smash",
};

/** Whoever is drawn as the character: what they do, with what gear, and whether it is put away. */
export type Posing = Pick<Game, "hero" | "progress" | "weaponsAway"> &
	Partial<Pick<Game, "arrows">>;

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

/** The weapon in the hand that does not strike. */
function waitingIn(gear: Gear, hand: Hand): HeldWeapon | null {
	let other = twoHanderOf(gear) === null ? weaponIn(gear, otherHand(hand)) : null;
	return other === null || other.weapon === "bow" || other.weapon === "cestus"
		? null
		: other.weapon;
}

/** How far the aim turns away from the way the character faces, in radians, clockwise. */
function tiltOf({ aim, facing }: Hero): number {
	if (aim === null) return 0;
	let front = FACINGS[facing];
	return Math.atan2(front.x * aim.y - front.y * aim.x, front.x * aim.x + front.y * aim.y);
}

/** How a hit moves its weapon. */
export function actOf(action: Strike): Act {
	let { kind, weapon } = action;
	if (weapon === "bow") return "draw";
	if (weapon === "sling") return kind === "charge" ? "whirl" : "swing";
	if (weapon === "chakram") return "swing";
	if (weapon === "cestus" || weapon === "fists") return "punch";
	if (weapon === "spear" || weapon === "trident") return "thrust";
	if (weapon === "heavy-sword" || weapon === "staff") return kind === "spin" ? "slam" : "heave";
	if (weapon === "hammer") {
		if (action.kind === "charge") return "heave";
		let isSlam = action.kind === "spin" || action.isHeavy || isFinisher(weapon, action.step);
		return isSlam ? "slam" : "heave";
	}
	if (action.kind === "swing" && !isFinisher(weapon, action.step)) return "swing";
	return THRUSTERS.has(weapon) ? "thrust" : "swing";
}

/** How far through its hit the character is, from 0 to 1, some seconds ago. */
export function shareOf(action: Strike & { kind: "swing" | "spin" }, ago = 0): number {
	let whole = 0;
	if (action.kind === "swing") whole = timeOf(action);
	else if (!isShooting(action.weapon)) whole = MOVES[action.weapon].charged.time;
	return whole === 0 ? 1 : Math.min(1, Math.max(0, (action.time - ago) / whole));
}

/** Whether a charge has been held long enough to give everything. */
export function isReady(hero: Hero): boolean {
	return hero.action.kind === "charge" && chargeOf(hero, hero.action) >= 1;
}

/** How charged an attack is, or how drawn a shot, from 0 to 1. */
export function chargeOf(hero: Hero, action: HeroAction & { kind: "charge" }): number {
	let { hand, isHeavy, time, weapon } = action;
	if (!isShooting(weapon)) return Math.min(1, time / MOVES[weapon].charged.hold);
	let shots = SHOTS[weapon][isHeavy ? "heavy" : "chain"];
	let step = Math.min(hero.chain[isTwoHanded(weapon) ? "right" : hand], shots.length - 1);
	return Math.min(1, time / shots[step]!.time.full);
}

/** The share of its drawing a hit is at. A heavy weapon stays raised until its edge begins to cut. */
function momentShare(action: Strike, act: Act, hero: Hero, ago: number): number {
	if (action.kind === "charge") {
		if (act === "whirl") return (action.time / TURN) % 1;
		return act === "draw" ? chargeOf(hero, action) * STRING.full : 0.04;
	}
	let share = shareOf(action, ago);
	if (act === "draw") return STRING.loose;
	if (action.weapon === "sling" || action.weapon === "chakram")
		return HURLED.from + share * (HURLED.to - HURLED.from);
	if (act === "thrust" && action.kind === "spin") return Math.max(0.4, share);
	let from = action.kind === "swing" ? (blowOf(action)?.edge.from ?? 0) : 0;
	if (act !== "heave" || from === 0) return share;
	if (share < from) return (share / from) * HEAVE_FROM;
	return HEAVE_FROM + ((share - from) / (1 - from)) * (1 - HEAVE_FROM);
}

/** How a hit moves when it ends its chain, or null for any other one. A heavy hit keeps its own movement. */
function finishOf(action: Strike): Finish | null {
	if (action.kind !== "swing" || action.isHeavy) return null;
	if (!isFinisher(action.weapon, action.step)) return null;
	return FINISHES[action.weapon] ?? null;
}

/** The step a hit is drawn as: fists alternate, unless one holds a shield, and end with an uppercut. */
function stepOf(action: Strike, isLone: boolean): number {
	if (action.kind !== "swing") return 0;
	if (actOf(action) !== "punch") return action.step;
	if (isFinisher(action.weapon, action.step)) return 2;
	return isLone ? 0 : action.step % 2;
}

/** The character turning once around itself with the sword out. */
function spinning(hero: Hero, action: HeroAction & { kind: "spin" }, ago: number): Stance {
	let share = shareOf(action, ago);
	let ways = ["down", "left", "up", "right"] as const;
	let side = action.hand === "right" ? 1 : -1;
	let facing = ways[(ways.indexOf(hero.facing) + side * Math.floor(share * 4) + 4) % 4]!;
	let front = FACINGS[hero.facing];
	let turn = Math.atan2(front.y, front.x) + Math.PI / 2 + side * (share - 0.5) * Math.PI * 2.4;
	let place = { x: Math.sin(turn) * AROUND, y: -AROUND - Math.cos(turn) * AROUND, turn };
	let isFront = Math.cos(turn) < 0;
	let held = [{ hand: action.hand, from: GRIPS["long-sword"], isFront, ...place } as const];
	let body = stanceOf({
		weapon: "long-sword",
		hand: action.hand,
		act: "swing",
		facing,
		share: 0.5,
	});
	return { ...body, held, fists: isFront ? [{ x: place.x, y: place.y }] : [] };
}

/** The character in the middle of an attack. */
function striking(game: Posing, action: Strike, time: number, ago: number): Stance {
	let { hero } = game;
	if (action.kind === "spin" && action.weapon === "long-sword") return spinning(hero, action, ago);
	let act = actOf(action);
	let isBraced = action.kind === "charge" && THRUSTERS.has(action.weapon);
	let isLone = !isTwoHanded(action.weapon) || shieldHand(game.progress.gear) !== null;
	let hand = isLone ? action.hand : "right";
	let moment: Moment = {
		weapon: kindOf(action.weapon),
		hand,
		other: waitingIn(game.progress.gear, hand),
		act: isBraced ? "thrust" : act,
		facing: hero.facing,
		share: momentShare(action, act, hero, ago),
		step: stepOf(action, action.weapon === "fists" && isLone),
		tilt: tiltOf(hero),
		finish: finishOf(action),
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

/** What to ask for while nobody strikes: the right hand's weapon with the other one, or the left's alone. */
function resting(gear: Gear, facing: Facing): Moment {
	let isLeft = weaponIn(gear, "right") === null && weaponIn(gear, "left") !== null;
	let hand: Hand = isLeft ? "left" : "right";
	let weapon = kindOf(weaponIn(gear, hand)?.weapon ?? "fists");
	return { weapon, hand, other: waitingIn(gear, hand), act: "rest", facing, share: 0 };
}

/** The character standing with its gear in its hands, facing a side. */
export function restOf(gear: Gear, facing: Facing): Stance {
	return stanceOf(resting(gear, facing));
}

/**
 * The character at this moment, or some seconds earlier in the attack it is in the middle of, which is
 * where the light behind a blade comes from. A hand whose chakram is in the air is empty. Weapons stay away wherever the game keeps them away.
 */
export function stanceFor(game: Posing, time: number, ago = 0): Stance {
	let { arrows = [] } = game;
	let stance = posedAs(game, time, ago);
	let held = stance.held.filter(({ hand }) => !isAway({ arrows }, hand));
	return held.length === stance.held.length ? stance : { ...stance, held };
}

/** The character on an animal, which moves for them: they only let go of what they hold to put it away or to drink. */
function riding(stance: Stance, isAway: boolean, action: HeroAction): Stance {
	if (action.kind === "drink" || action.kind === "recall") {
		return { ...stance, pose: "guard", frame: 0 };
	}
	return isAway ? { ...stance, held: [], fists: [] } : stance;
}

/** The character at a moment with everything they hold in their hands. */
function posedAs(game: Posing, time: number, ago: number): Stance {
	let { hero, progress, weaponsAway } = game;
	let { action, facing } = hero;
	let { gear } = progress;
	if (isStrike(action)) return striking(game, action, time, ago);
	let moment = resting(gear, facing);
	if (riddenBy(hero) !== null) return riding(stanceOf(moment), weaponsAway, action);
	if (hero.moving) moment.stride = stride(hero.walked);
	if (hero.guard !== null && shieldHand(gear) === null) return bracing(moment);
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

/** Where the lower edge of a shield goes, from the feet, and whether it is in front of the body. */
type ShieldPlace = Vector & { isFront: boolean };

/** Where a shield in the left hand goes, by the side the character faces. */
const SHIELD_PLACES: Readonly<
	Record<"rest" | "strike" | "guard" | "back", Record<Facing, ShieldPlace>>
> = {
	back: {
		down: { x: 0, y: -5, isFront: false },
		right: { x: -6, y: -5, isFront: false },
		up: { x: 0, y: -4, isFront: true },
		left: { x: 6, y: -5, isFront: false },
	},
	rest: {
		down: { x: 6, y: -5, isFront: true },
		right: { x: -4, y: -4, isFront: false },
		up: { x: -6, y: -5, isFront: false },
		left: { x: -1, y: -4, isFront: true },
	},
	strike: {
		down: { x: 7.5, y: -4, isFront: true },
		right: { x: -5, y: -4, isFront: false },
		up: { x: -7.5, y: -5, isFront: false },
		left: { x: 5, y: -4, isFront: true },
	},
	guard: {
		down: { x: 0, y: -1, isFront: true },
		right: { x: 9, y: -3, isFront: false },
		up: { x: 0, y: -5, isFront: false },
		left: { x: -7, y: -3, isFront: true },
	},
};

/** The side a mirror shows the character facing. */
const OPPOSITE = { down: "down", up: "up", left: "right", right: "left" } as const;

/** Where the shield in a hand goes, or null while it is out of sight. The right hand mirrors the left. */
export function shieldPlace(
	{ action, facing, guard, mount }: Pick<Hero, "action" | "facing" | "guard" | "mount">,
	{ frame, pose }: Pick<Stance, "frame" | "pose">,
	hand: Hand,
): ShieldPlace | null {
	if (pose === "roll" || action.kind === "fallen") return null;
	if (riddenBy({ action, mount }) !== null) return SHIELD_PLACES.back[facing];
	if (hand === "right") {
		let place = shieldPlace({ action, facing: OPPOSITE[facing], guard }, { frame, pose }, "left");
		return place === null ? null : { ...place, x: -place.x };
	}
	if (guard !== null) {
		let push = guard < 0.08 ? 2 : 0;
		let front = FACINGS[facing];
		let place = SHIELD_PLACES.guard[facing];
		return { ...place, x: place.x + front.x * push, y: place.y + front.y * push };
	}
	if (isStrike(action)) return SHIELD_PLACES.strike[facing];
	let place = SHIELD_PLACES.rest[facing];
	return { ...place, y: place.y + (pose === "walk" && frame % 2 === 1 ? 1 : 0) };
}

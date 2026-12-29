/**
 * What the hits between allies and foes do. An ally's hit counts as the character's for everything but a
 * trophy, and practises the spell that called it. A foe's hit takes life, and may end the ally.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../combat";
import type { Game } from "../engine";
import type { Foe, Vector } from "../types";
import type { HitEffects } from "../weapons/effects";

import { landingWith } from "../casting";
import { directionTo, FACINGS, facingOf } from "../combat";
import { hitWithCompanion } from "../companions/blows";
import { kneel } from "../companions/kneeling";
import { isAnimal } from "../favors";
import { isBoss } from "../foes/bosses";
import { WITHIN_REACH } from "../foes/marks";
import { mindOf } from "../foes/mind";
import { isAwake, isBeaten, isHiding, isUnseen } from "../foes/state";
import { isGreat } from "../foes/stray";
import { tell } from "../growing";
import { isLeftToHero } from "../growth/missions";
import { ECLIPSE } from "../magic/branches/darkness/balance";
import { isWalled } from "../magic/branches/protection/fight";
import { leaveSilk } from "../magic/branches/threads/fight";
import { dropStandard, noteRally, rallyAt } from "../magic/branches/war/fight";
import { SPELLBOOK } from "../magic/spells";
import { isBlocked } from "../movement";
import { followHit, happen, namedHit } from "../named/named";
import { AILMENTS, joinEffects, slow, wrap } from "../weapons/effects";

import type { Ally, Teammate } from "./state";

import { ANSWERS, ALLY_EARNS, ALLY_EFFECTS, ALLY_TIMES } from "./balance";
import { auraOn, eventOf, hasEffect, isOpenToHits, powerOfAlly, wholeOfAlly } from "./state";

/** How directly a hit has to come at an ally's front for its shield to be in the way, as a cosine. */
const FRONT = 0.35;

/** How wide a figure is for what bursts near it. */
const WIDE = 6;

/** What a hit of an ally is besides the ally's own numbers. */
interface Landing {
	direction: Vector;
	/** The share of the ally's power and of its wounds. */
	share?: number;
	/** Seconds it leaves the foe open, for a hit that always stuns. */
	stun?: number;
}

/**
 * What goes with each hit of an ally on a foe, by the effects its spell has and what its own attack leaves. A boss never catches fire from
 * one, since flames that are always fed would empty its bar with nobody else fighting.
 */
function effectsOf(ally: Ally, foe: Foe): HitEffects {
	let { burn: carried, ...own } = ally.form.carries ?? {};
	let burn = hasEffect(ally, "burn") ? ALLY_EFFECTS.burn : carried;
	let push = (ally.form.shoves ?? 0) + (hasEffect(ally, "push") ? ALLY_EFFECTS.push : 0);
	return {
		...own,
		...(push > 0 ? { push } : {}),
		...(hasEffect(ally, "poison") ? { poison: ALLY_EFFECTS.poison } : {}),
		...(hasEffect(ally, "slow") ? { slow: ALLY_EFFECTS.slow } : {}),
		...(hasEffect(ally, "soak") ? { soak: ALLY_EFFECTS.soak } : {}),
		...(burn !== undefined && !isBoss(foe.species) ? { burn } : {}),
	};
}

/** Seconds a hit of an ally leaves a foe open: a stun every now and then, so nobody is held for good. */
function stunOf(ally: Ally): number {
	return hasEffect(ally, "stun") && ally.stuns <= 0 ? ALLY_EFFECTS.stun : 0;
}

/** Seconds the silk of an ally holds a foe, which is none while the last one is recent. */
function holdOf({ form }: Ally, foe: Foe): number {
	let { wraps } = form;
	if (wraps === undefined || foe.wrapped !== undefined) return 0;
	return isGreat(foe) ? wraps.brief : wraps.holds;
}

/** Leaves silk around a foe a blow has just held, and on the floor under it once the spell has learned to. */
function weave(game: Game, ally: Ally, foe: Foe, held: number): void {
	wrap(foe, ally.form.wraps?.again);
	if (hasEffect(ally, "slow")) slow(foe, held / AILMENTS.slow + ALLY_EFFECTS.slow);
	if (hasEffect(ally, "area")) leaveSilk(game, foe);
}

/** Whether a foe is the one the character is hitting, for an ally that pairs up with them. */
export function isPaired(game: Game, { form }: Teammate, foe: Foe): boolean {
	let { pairs } = form;
	return pairs !== undefined && game.lastStruck === foe && game.leftAlone <= pairs.within;
}

/** Gives the character the mana that goes with a hit of an ally, until it has given all it can. */
export function feed({ magic }: Game, ally: Ally): void {
	let { feeds } = ally.form;
	if (feeds === undefined) return;
	let { each, most } = hasEffect(ally, "mana") ? feeds.more : feeds;
	let given = Math.max(0, Math.min(each, most - ally.fed));
	ally.fed += given;
	magic.restore(given);
}

/** Lands a hit of an ally on a foe, and answers whether it got past its shield. */
export function hitFoe(
	game: Game,
	ally: Teammate,
	foe: Foe,
	{ direction, share = 1, stun = 0 }: Landing,
): boolean {
	if (ally.kind === "escorted") return false;
	if (ally.kind === "companion") return hitWithCompanion(game, ally, foe, { direction, share });
	if (isBeaten(foe) || foe.isDummy === true || isUnseen(foe)) return false;
	if (isLeftToHero(game, foe)) return false;
	let { damage, spell } = ally.form;
	let { bite } = SPELLBOOK[spell].numbers;
	let named = namedHit(game, foe, { harm: "ally", spell, damage, direction });
	let effects = joinEffects(effectsOf(ally, foe), named.effects);
	let part = share * (ally.form.share ?? 1) * rallyAt(game, ally);
	let paired = isPaired(game, ally, foe) ? (ally.form.pairs?.power ?? 1) : 1;
	let power = powerOfAlly(game, ally) * part * named.power * paired;
	let hit: Hit = { power, direction, damage, effects };
	let held = holdOf(ally, foe);
	let open = Math.max(stun, stunOf(ally), held);
	let landed = landingWith(game, ally.given, open)(foe, hit, {
		bite: bite * part,
		harm: "ally",
		spell,
	});
	if (!landed) return false;
	if (held > 0) weave(game, ally, foe, held);
	noteRally(game, ally, foe);
	followHit(game, foe, named, { damage, direction, power });
	feed(game, ally);
	game.train("magic", ALLY_EARNS, foe);
	if (ally.met.has(foe)) return true;
	ally.met.add(foe);
	game.magic.practise(spell);
	return true;
}

/** Hits every awake foe around a point, away from it. */
export function burstAround(
	game: Game,
	ally: Teammate,
	{ except, radius, share, x, y }: Vector & { radius: number; share: number; except?: Foe },
): void {
	let near = game.room.foes.filter(
		(foe) => foe !== except && Math.hypot(foe.x - x, foe.y - y) <= radius + WIDE,
	);
	for (let foe of near) {
		if (!isHiding(foe) && isAwake(foe)) {
			hitFoe(game, ally, foe, { direction: directionTo({ x, y }, foe), share });
		}
	}
}

/** Takes a share of an ally's life with no blow, and ends it when that was all it had left. */
export function wither(game: Game, ally: Ally, share: number): void {
	ally.life = Math.max(0, ally.life - share);
	if (ally.life <= 0) fall(game, ally);
}

/** Takes an ally out of the room as it falls apart, with whatever its spell leaves then; whoever is no ally of a spell kneels. */
function fall(game: Game, ally: Teammate): void {
	if (ally.mate !== null) {
		kneel(game, ally);
		return;
	}
	game.allies = game.allies.filter((one) => one !== ally);
	game.emit("ally-fell", ally, { ally: ally.kind });
	happen(game, "ally-fell", { at: ally });
	if (isAnimal(ally)) tell(game, { kind: "mourned" });
	dropStandard(game, ally);
	let { burst } = ally.form;
	if (burst === undefined || !hasEffect(ally, "explode")) return;
	game.emit("ally-slam", ally, { ally: ally.kind, radius: burst.radius });
	burstAround(game, ally, { x: ally.x, y: ally.y, ...burst });
}

/** What an eclipse leaves of the power of a foe's hit on an ally, as of one on the character. */
function dimOf({ magic }: Game, { by }: Hit, from: Foe | null): number {
	if (!magic.field.isDark) return 1;
	let species = from?.species ?? (by?.by === "foe" ? by.species : null);
	return species !== null && isBoss(species) ? ECLIPSE.dims.boss : ECLIPSE.dims.common;
}

/**
 * Has what the character wears answer a foe for its blow on an ally, as it does for one on them, but only
 * every few seconds: allies take many more blows, and none of those costs a wound.
 */
function answerFor(game: Game, foe: Foe, { direction }: Hit, hasShield: boolean): void {
	let { answered } = mindOf(foe);
	if (answered.any > 0 || isLeftToHero(game, foe)) return;
	let stunned = game.answerBlow(foe, direction, { hasShield, stuns: answered.stun <= 0 });
	if (stunned === null) return;
	answered.any = ANSWERS.again;
	if (stunned > 0) answered.stun = stunned + ANSWERS.stun;
}

/** Counts down the seconds until each foe can be answered again. */
export function stepAnswers({ room }: Game, seconds: number): void {
	for (let foe of room.foes) {
		let { answered } = mindOf(foe);
		answered.any = Math.max(0, answered.any - seconds);
		answered.stun = Math.max(0, answered.stun - seconds);
	}
}

/**
 * Lands an attack on an ally, and answers whether it did. One that comes at the front of a shield takes a
 * share, and one that has learned to gives part of a close one back to `from`, which the character's armor
 * answers too.
 */
export function strikeAlly(game: Game, ally: Teammate, hit: Hit, from: Foe | null = null): boolean {
	if (!isOpenToHits(ally) || !game.allies.includes(ally) || isWalled(game, from, ally))
		return false;
	if (ally.isShielded === true) {
		ally.isShielded = false;
		ally.safe = ALLY_TIMES.safe;
		game.emit("splintered", ally, eventOf(ally));
		return true;
	}
	let { guards, isFirm } = ally.form;
	let front = FACINGS[ally.facing];
	let isFacing = -(front.x * hit.direction.x + front.y * hit.direction.y) > FRONT;
	let isWarded = auraOn(game, ally).some((one) => hasEffect(one, "endure"));
	let share = (isFacing ? guards.front : guards.rest) * (isWarded ? ALLY_EFFECTS.aura.wounds : 1);
	let taken = hit.power * dimOf(game, hit, from) * share;
	ally.life = Math.max(0, ally.life - taken / wholeOfAlly(game, ally));
	ally.safe = ALLY_TIMES.safe;
	ally.sinceHit = 0;
	game.emit("ally-hit", ally, eventOf(ally));
	let isShielded = isFacing && guards.front < 1;
	if (!isFirm && !isShielded) {
		let push = { x: hit.direction.x * 60, y: hit.direction.y * 60 };
		ally.action = { kind: "stagger", time: 0, push };
	}
	let { near, share: returned } = ALLY_EFFECTS.reflect;
	let away = from === null ? Infinity : Math.hypot(from.x - ally.x, from.y - ally.y);
	let isClose = away < near;
	if (isClose && isFacing && hasEffect(ally, "reflect")) {
		hitFoe(game, ally, from!, { direction: directionTo(ally, from!), share: returned });
	}
	if (from !== null && ally.mate === null && away < WITHIN_REACH) {
		answerFor(game, from, hit, isFacing && guards.front < guards.rest);
	}
	if (ally.life <= 0) fall(game, ally);
	return true;
}

/**
 * Has an ally that has learned to stand between the character and a blow meant for them, and answers whether
 * one did. It has to be near and free to move, and takes the blow as any other.
 */
export function coverHero(game: Game, hit: Hit): boolean {
	let { ahead, every, near } = ALLY_EFFECTS.cover;
	let { allies, hero, room } = game;
	let ally = allies.find(
		(one) =>
			hasEffect(one, "cover") &&
			one.covers <= 0 &&
			isOpenToHits(one) &&
			Math.hypot(one.x - hero.x, one.y - hero.y) <= near,
	);
	if (ally === undefined) return false;
	let back = { x: -hit.direction.x, y: -hit.direction.y };
	let spot = { x: hero.x + back.x * ahead, y: hero.y + back.y * ahead };
	if (!isBlocked({ room }, spot)) Object.assign(ally, spot);
	ally.facing = facingOf(back);
	ally.covers = ally.form.stands?.covers ?? every;
	game.emit("covered", ally, eventOf(ally));
	let { by } = hit;
	let from = by?.by === "foe" ? room.foes.find(({ id }) => id === by.id) : undefined;
	strikeAlly(game, ally, hit, from ?? null);
	return true;
}

/** Lands an attack of a foe on every ally it covers. */
export function sweepAllies(
	game: Game,
	covers: (ally: Teammate) => boolean,
	hitOn: (ally: Teammate) => Hit,
	from: Foe | null = null,
): void {
	for (let ally of game.allies) if (covers(ally)) strikeAlly(game, ally, hitOn(ally), from);
}

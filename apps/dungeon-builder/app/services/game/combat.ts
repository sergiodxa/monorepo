/**
 * Blows, wounds and deaths. A blow lands a moment after its swing begins, so what is seen and what is
 * suffered agree, and whoever deals the last one gets the credit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Fighter, Harm } from "./balance";
import type { Guard, State, Visitor } from "./state";
import type { Point } from "./types";

import {
	ANIMA,
	BELONGINGS,
	BLOW,
	CLASSES,
	HURT_SHOWS,
	LEVEL,
	RETURN,
	SPECIES,
	STARVED,
} from "./balance";
import { worthAt } from "./depth";
import { face, isClear, show } from "./movement";
import { bandOf, gainEther, isGuard, nextNumber, steps, tileOf } from "./state";

/** The numbers a figure fights with at level 1. */
export function statsOf(figure: Guard | Visitor): Fighter {
	return isGuard(figure) ? SPECIES[figure.species] : CLASSES[figure.class];
}

/** The whole health of somebody at a level. */
export function healthAt(stats: Fighter, level: number): number {
	return Math.round(stats.health * (1 + LEVEL.health * (level - 1)));
}

/** A copy of where a figure is, for an event to keep. */
export function placeOf(figure: Point): Point {
	return { x: figure.x, y: figure.y };
}

/** Finds a living figure by its id. */
export function findFigure(state: State, id: string | null): Guard | Visitor | undefined {
	if (id === null) return undefined;
	let isIt = (figure: Guard | Visitor) => figure.id === id;
	return state.world.monsters.find(isIt) ?? state.world.adventurers.find(isIt);
}

/** Whether a figure can strike another from where it stands. */
export function canReach(state: State, figure: Guard | Visitor, target: Point, slack = 0): boolean {
	let distance = Math.hypot(target.x - figure.x, target.y - figure.y);
	return distance <= statsOf(figure).reach + slack && isClear(state, figure, target);
}

/** Starts a blow at somebody in reach, once the last one is over. */
export function swing(figure: Guard | Visitor, target: Guard | Visitor): void {
	if (figure.lock > 0 && figure.pose === "attack") return;
	face(figure, target);
	if (figure.cooldown > 0) return;
	figure.cooldown = steps(statsOf(figure).every);
	figure.windup = steps(BLOW.lands);
	figure.aim = target.id;
	show(figure, "attack", BLOW.shows);
}

/** What a blow takes from a target: its power, the luck of the moment, and what the target is weak to. */
function measureBlow(state: State, figure: Guard | Visitor, target: Guard | Visitor): number {
	let damage = statsOf(figure).damage * (1 + LEVEL.damage * (figure.level - 1));
	damage *= state.random.blows.float(BLOW.least, BLOW.most);
	if (isGuard(figure)) return state.starved ? damage * STARVED.damage : damage;
	let harm: Harm = CLASSES[figure.class].harm;
	if (!isGuard(target)) return damage;
	let species = SPECIES[target.species];
	return harm === species.weakTo ? damage * species.weakness : damage;
}

/** Lands the blow under way when its moment comes, unless the target has got out of reach. */
export function landBlow(state: State, figure: Guard | Visitor): void {
	if (figure.windup === 0) return;
	figure.windup -= 1;
	if (figure.windup > 0) return;
	let target = findFigure(state, figure.aim);
	figure.aim = null;
	if (!target || !canReach(state, figure, target, BLOW.slack)) return;
	wound(state, target, measureBlow(state, figure, target), figure);
}

/** Takes health from a figure, and its life when none is left. `by` is null when a trap did it. */
export function wound(
	state: State,
	target: Guard | Visitor,
	amount: number,
	by: Guard | Visitor | null,
): void {
	let damage = Math.max(1, Math.round(amount));
	target.health = Math.max(0, target.health - damage);
	state.events.push({
		type: "struck",
		target: target.id,
		by: by?.id ?? null,
		damage,
		at: placeOf(target),
	});
	if (target.health > 0) {
		if (target.pose !== "attack" || target.lock === 0) show(target, "hurt", HURT_SHOWS);
		if (by && target.foe === null) target.foe = by.id;
		return;
	}
	if (isGuard(target)) fell(state, target);
	else slay(state, target);
	if (by && by.health > 0) credit(state, by);
}

/** Gives health back, and answers how much was missing. */
export function heal(state: State, figure: Guard | Visitor, amount: number): number {
	let given = Math.min(Math.round(amount), figure.maxHealth - figure.health);
	if (given <= 0) return 0;
	figure.health += given;
	state.events.push({ type: "healed", target: figure.id, amount: given, at: placeOf(figure) });
	return given;
}

/** Raises a figure one level, which also closes part of its wounds. */
export function levelUp(state: State, figure: Guard | Visitor): void {
	if (figure.level >= LEVEL.highest) return;
	figure.level += 1;
	let before = figure.maxHealth;
	figure.maxHealth = healthAt(statsOf(figure), figure.level);
	let gained = figure.maxHealth - before + figure.maxHealth * LEVEL.heals;
	figure.health = Math.min(figure.maxHealth, Math.round(figure.health + gained));
	state.events.push({
		type: "leveled",
		figure: figure.id,
		level: figure.level,
		at: placeOf(figure),
	});
}

/** How many kills in all take somebody past a level: one more for each level, and twice that for people. */
function killsFor(figure: Guard | Visitor): number {
	let total = (figure.level * (figure.level + 1)) / 2;
	return isGuard(figure) ? total : total * 2;
}

/** Counts a kill for whoever dealt the last blow. */
function credit(state: State, figure: Guard | Visitor): void {
	figure.kills += 1;
	if (figure.kills >= killsFor(figure)) levelUp(state, figure);
}

/** The éter a monster gives back when it dies: half its cost, and a bit more for each level.
 * One raised at a nest cost nothing and gives nothing. */
export function returnOf(guard: Guard): number {
	if (guard.raised) return 0;
	let share = Math.min(RETURN.most, RETURN.share + RETURN.level * (guard.level - 1));
	return Math.round(SPECIES[guard.species].cost * share);
}

/** A monster dies for good. */
function fell(state: State, guard: Guard): void {
	let { world } = state;
	world.monsters = world.monsters.filter((one) => one !== guard);
	world.tally.lost += 1;
	let ether = gainEther(state, returnOf(guard));
	state.events.push({ type: "fell", monster: guard, ether, at: placeOf(guard) });
}

/** The éter the core gets from somebody: their own, worth more the deeper they died, and what they drained with interest. */
export function animaOf(state: State, visitor: Visitor): number {
	let own = ANIMA.base + ANIMA.level * visitor.level + (visitor.class === "mage" ? ANIMA.mage : 0);
	own = Math.round(own * worthAt(state, tileOf(state, visitor)));
	return own + Math.ceil(visitor.drained * ANIMA.interest);
}

/** An adventurer dies: their belongings stay where they fell, and their ánima leaves for the core. */
function slay(state: State, visitor: Visitor): void {
	let { world } = state;
	let at = placeOf(visitor);
	let left: string[] = [];
	let leave = (kind: "gold" | "gear", worth: number, aside: number) => {
		let id = `b${nextNumber(state)}`;
		let x = Math.min(Math.floor(at.x) + 0.85, Math.max(Math.floor(at.x) + 0.15, at.x + aside));
		world.belongings.push({ id, kind, worth, x, y: at.y });
		left.push(id);
	};
	leave("gear", BELONGINGS.base + BELONGINGS.level * visitor.level, -0.12);
	if (visitor.gold > 0) leave("gold", visitor.gold, 0.12);

	let anima = `s${nextNumber(state)}`;
	world.animas.push({
		id: anima,
		name: visitor.name,
		class: visitor.class,
		ether: animaOf(state, visitor),
		waiting: false,
		...at,
	});
	world.adventurers = world.adventurers.filter((one) => one !== visitor);
	world.tally.killed += 1;
	state.mourning += 1;
	let band = bandOf(state, visitor);
	if (band) {
		band.members = band.members.filter((id) => id !== visitor.id);
		band.killed += 1;
		state.fallen.set(anima, { visitor, band, tile: tileOf(state, visitor), left });
	}
	state.events.push({ type: "slain", adventurer: visitor, at });
}

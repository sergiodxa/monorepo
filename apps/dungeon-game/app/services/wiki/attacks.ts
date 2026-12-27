/**
 * The rows of an enemy's attacks: the numbers a player needs to answer each one, read from the moves the
 * engine plays, with ids that name the attack so a list can ask for one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InfoboxRow } from "@sdxc/wiki";

import type { Move } from "~/app/services/game/foes/moves";
import type { Foe, FoeSpecies } from "~/app/services/game/types";

import { powerOf } from "~/app/services/game/foes/state";

import type { Words } from "./words";

import { linkTo, rounded } from "./words";

/** The row of a number, by the name its label has; one the attack lacks has no row. */
type Numbers = Partial<Record<keyof Words["wiki"]["attack"], number | string>>;

/** What only some kinds of attack have. */
function ownNumbers(move: Move, words: Words): Numbers {
	switch (move.kind) {
		case "run":
			return { speed: move.speed, ...(move.stun === undefined ? {} : { wall: move.stun }) };
		case "shoot":
			return { speed: move.speed, shots: (move.count ?? 1) * (move.times ?? 1) };
		case "sweep":
			return { reach: move.reach };
		case "slam":
			return {
				radius: move.radius,
				marks: move.count ?? 1,
				...(move.lasts === undefined ? {} : { lasts: move.lasts }),
			};
		case "dive":
			return { away: move.time, ...(move.radius === 0 ? {} : { radius: move.radius }) };
		case "throw":
			return { radius: move.radius, ...(move.fuse === undefined ? {} : { fuse: move.fuse }) };
		case "poise":
			return { waits: move.time };
		case "call":
			return {
				...(move.rouses === undefined ? {} : { rouses: move.rouses }),
				...(move.mends === undefined ? {} : { mends: move.mends * 100 }),
				...(move.brings === undefined ? {} : { brings: broughtBy(words, move.brings) }),
			};
	}
}

/** Who an attack brings, each once and as a link, with how many when there are several. */
function broughtBy(words: Words, brings: ReadonlyArray<FoeSpecies>): string {
	return [...new Set(brings)]
		.map((species) => {
			let count = brings.filter((other) => other === species).length;
			return count === 1 ? linkTo(words, species) : `${count} × ${linkTo(words, species)}`;
		})
		.join(", ");
}

/** Whether an attack hurts nobody by itself: a call, a stance, or a way out of a wall. */
export function isHarmless(move: Move): boolean {
	return (
		move.kind === "call" || move.kind === "poise" || (move.kind === "dive" && move.radius === 0)
	);
}

/** What an attack does, in the order its rows are read. A call hurts nobody, so it has no power. */
function numbersOf(foe: Foe, move: Move, words: Words): Numbers {
	let trail = move.kind === "run" ? move.trail : undefined;
	return {
		...(isHarmless(move) ? {} : { power: powerOf(foe, move) }),
		warning: move.windup,
		pause: move.rest,
		stamina: move.cost,
		range: `${move.range.from}–${move.range.to}`,
		...ownNumbers(move, words),
		...(trail === undefined ? {} : { lasts: trail.lasts }),
		...(move.cooldown === undefined ? {} : { cooldown: move.cooldown }),
		...move.effects,
	};
}

/**
 * The rows of an attack.
 * @param before - What the ids and the labels begin with, for an attack that shares its group
 */
export function rowsOfAttack(
	foe: Foe,
	move: Move,
	words: Words,
	before: { id: string; label: string } = { id: "", label: "" },
): InfoboxRow[] {
	let numbers = numbersOf(foe, move, words);
	return (Object.keys(words.wiki.attack) as Array<keyof Numbers>).flatMap((name) => {
		let value = numbers[name];
		if (value === undefined) return [];
		return [
			{
				id: `${before.id}${move.id}-${name}`,
				label: `${before.label}${words.wiki.attack[name]}`,
				value: typeof value === "number" ? rounded(value) : value,
			},
		];
	});
}

/** The name of an attack. */
export function nameOf(move: Move, words: Words): string {
	return words.wiki.attacks[move.id] ?? move.id;
}

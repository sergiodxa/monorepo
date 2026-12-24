/**
 * Talking in the streets: each person goes through their lines, some of them tell what happened below to
 * whoever has been deep enough, an adventurer may bring back something lost, and walking away ends it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Person, PersonId } from "./types";
import type { FragmentId } from "./world/types";

import { returnLost } from "./bags";
import { PEOPLE } from "./balance";
import { directionTo, facingOf } from "./combat";
import { ADVENTURERS } from "./economy/state";
import { hear, nextLegend } from "./world/story";

/** Who tells each legend of the one who went before. */
const TELLERS: Readonly<Partial<Record<FragmentId, PersonId>>> = {
	"legend-1": "neighbor-1",
	"legend-2": "neighbor-5",
	"legend-3": "neighbor-4",
};

/** What each person has said so far, which picks their next line. */
export type Spoken = Map<PersonId, number>;

/** Starts a talk: both look at each other, and the person says a legend, what they
 * bring back or their next line. */
export function speakTo(game: Game, person: Person, spoken: Spoken): void {
	let { hero, progress } = game;
	person.talking = true;
	person.goal = null;
	person.facing = facingOf(directionTo(person, hero));
	hero.facing = facingOf(directionTo(hero, person));
	let times = spoken.get(person.id) ?? 0;
	let line = times % PEOPLE.lines;
	let legend = nextLegend(progress.world, progress.deepest);
	let friend = ADVENTURERS.find((id) => id === person.id);
	let returned = friend === undefined ? null : returnLost(progress, friend);
	if (legend !== null && TELLERS[legend] === person.id) {
		progress.world = hear(progress.world, legend);
		game.speech = { person: person.id, line, fragment: legend };
	} else if (returned) {
		game.speech = { person: person.id, line, returned };
		game.emit("returned", person, { item: returned.item });
	} else {
		spoken.set(person.id, times + 1);
		game.speech = { person: person.id, line };
	}
	game.emit("talked", person);
}

/** Ends what someone was saying, and lets them go on with their day. */
export function hush(game: Game): void {
	game.speech = null;
	for (let person of game.people) {
		if (person.talking) person.pause = PEOPLE.pause.from;
		person.talking = false;
	}
}

/** Ends the talk once the character has walked away from whoever was speaking. */
export function endFarTalk(game: Game): void {
	let speaker = game.people.find((person) => person.talking);
	if (speaker === undefined) return;
	let distance = Math.hypot(speaker.x - game.hero.x, speaker.y - game.hero.y);
	if (distance > PEOPLE.leave) hush(game);
}

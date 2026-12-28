/**
 * What the assistant says. She turns what happens into short notices with facts, a few at a time, and
 * keeps one piece of advice for whoever is still learning what a dungeon needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Adventurer, GameEvent, Point, World } from "~/app/services/game/types";
import type { IconId } from "~/resources/art/types";
import type { Words } from "~/resources/locales/en";

import { STEPS_PER_SECOND } from "~/app/services/game/types";

/** One thing she said, and where it happened. */
export interface Notice {
	id: number;
	text: string;
	/** The drawing that goes with it. */
	sign: IconId;
	at: Point | null;
	/** A warning stays when there is no room for all. */
	tone: "calm" | "good" | "warning";
	/** The step of the game it was said at. */
	born: number;
}

export type HintId = keyof Words["hints"];

/** The most notices at once, and the steps of the game each one stays, so none outlives its news. */
const MOST = 3;
const LIFE = 16 * STEPS_PER_SECOND;

/** How many groups come before she stops explaining belongings. */
const LESSONS = 4;

/** What each piece of advice shows: the buttons of the bar it asks for, or what it is about. */
export const HINT_SIGNS: Record<HintId, readonly IconId[]> = {
	way: ["dig"],
	join: ["dig", "floors"],
	bait: ["dig", "rooms"],
	defence: ["traps", "monsters"],
	wait: ["groups"],
	belongings: ["gear"],
	full: ["ether"],
};

/** The next thing the dungeon needs, or null when it has what it takes. */
export function hintOf(world: World): HintId | null {
	if (!world.open) return "way";
	if (world.floors.some(({ joined }) => !joined)) return "join";
	let pieces = world.tiles.flatMap(({ piece }) => piece ?? []);
	if (!pieces.some(({ id }) => id === "chest")) return "bait";
	let hasTrap = pieces.some(({ id }) => id === "spikes" || id === "sticky");
	if (!hasTrap && world.monsters.length === 0) return "defence";
	if (world.ether >= world.capacity) return "full";
	if (world.tally.groups === 0) return "wait";
	if (world.adventurers.length > 0) return null;
	if (world.belongings.length > 0 && world.tally.groups < LESSONS) return "belongings";
	return null;
}

/** The middle of the members of a group who are still inside, or null when nobody is. */
export function middleOf(members: readonly Point[]): Point | null {
	if (members.length === 0) return null;
	let sum = members.reduce((total, { x, y }) => ({ x: total.x + x, y: total.y + y }), {
		x: 0,
		y: 0,
	});
	return { x: sum.x / members.length, y: sum.y / members.length };
}

/** The assistant of one game. */
export class Assistant {
	notices: Notice[] = [];
	#count = 0;
	/** What she already said of each group, so a visit is not told blow by blow. */
	#said: Set<string>;

	constructor(
		readonly world: World,
		readonly words: Words,
		told: readonly string[] = [],
	) {
		this.#said = new Set(told);
	}

	/** What was said once and will not be said again, for a save to remember. */
	get told(): string[] {
		return [...this.#said];
	}

	/** Tells what happened, if it is worth telling. */
	hear(event: GameEvent): void {
		let { core, entrance, monsters } = this.world;
		let { notices } = this.words;
		switch (event.type) {
			case "opened":
				return this.#say("entrance", notices.opened, entrance, "good");
			case "entered":
				this.#say(
					event.classes.length === 1 ? (event.classes[0] ?? "groups") : "groups",
					notices.entered(event.classes),
					entrance,
					"calm",
				);
				for (let known of event.rivals) {
					let rival = this.#find(known);
					let { class: id = null, level = null, name = known } = rival ?? {};
					this.#say(id ?? "groups", notices.rival(name, id, level), rival ?? entrance, "warning");
				}
				return;
			case "fleeing": {
				let left = this.world.adventurers.filter(({ group }) => group === event.group);
				if (left.length === 0) return;
				let gold = left.reduce((total, one) => total + one.gold, 0);
				let line = notices.fleeing(left.length, Math.round(gold));
				return this.#say("escaped", line, middleOf(left), "calm");
			}
			case "stole": {
				let thief = this.#find(event.by);
				if (thief === null || this.#hasSaid(`${event.from} ${thief.group}`)) return;
				let tell = event.from === "chest" ? notices.stole : notices.pickedUp;
				let line = tell(thief.name, Math.round(event.gold));
				return this.#say("gold", line, event.at, "calm");
			}
			case "drained": {
				let mage = this.#find(event.by);
				if (mage === null || this.#hasSaid(`drained ${mage.group}`)) return;
				return this.#say("ether", notices.draining(mage.name), core, "warning");
			}
			case "fell":
				if (monsters.some(({ id }) => id !== event.monster.id)) return;
				return this.#say("lost", notices.undefended, event.at, "warning");
			case "ended": {
				let { drained, escaped, gold, killed } = event;
				let line = notices.ended(escaped, killed, Math.round(gold), Math.round(drained));
				if (escaped === 0) return this.#say("killed", line, entrance, "good");
				return this.#say("escaped", line, entrance, "calm");
			}
			case "born":
				if (this.#hasSaid("born")) return;
				return this.#say("goblin", notices.born, event.at, "good");
			case "deepened": {
				let floor = this.world.floors[event.floor];
				return this.#say("deepen", notices.deepened, floor?.arrival ?? core, "good");
			}
			case "joined":
				return this.#say("ether", notices.joined, core, "good");
			case "climbed": {
				let one = this.#find(event.figure);
				if (one === null || event.to < event.from) return;
				if (this.#hasSaid(`down ${event.to} ${one.group}`)) return;
				return this.#say("groups", notices.wentDown, one, "calm");
			}
			case "emptied":
				return this.#say("ether", notices.emptied, core, "warning");
			default:
		}
	}

	/** Forgets what was said long ago. */
	tidy(): void {
		this.notices = this.notices.filter(({ born }) => this.world.step - born < LIFE);
	}

	/** Takes a notice away. */
	dismiss(id: number): void {
		this.notices = this.notices.filter((notice) => notice.id !== id);
	}

	/** Whether this was said before; from now on, it was. */
	#hasSaid(what: string): boolean {
		if (this.#said.has(what)) return true;
		this.#said.add(what);
		return false;
	}

	/** An adventurer who is inside, by id or by name. */
	#find(known: string): Adventurer | null {
		let { adventurers } = this.world;
		return adventurers.find(({ id, name }) => id === known || name === known) ?? null;
	}

	#say(sign: IconId, text: string, at: Point | null, tone: Notice["tone"]): void {
		this.#count += 1;
		let place = at === null ? null : { x: at.x, y: at.y };
		this.notices.push({ id: this.#count, sign, text, at: place, tone, born: this.world.step });
		if (this.notices.length <= MOST) return;
		let calm = this.notices.findIndex((notice) => notice.tone !== "warning");
		this.notices.splice(Math.max(0, calm), 1);
	}
}

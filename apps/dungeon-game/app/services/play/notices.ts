/**
 * What the game tells the player for a few seconds: what just happened, what they learned, and what
 * goes wrong with their gear. It remembers how things were before, to tell what changed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { SpellEvent } from "~/app/services/game/magic/field";
import type { Attributes } from "~/app/services/game/progress";
import type { GameEvent, GearKind, Item } from "~/app/services/game/types";

import { ATTRIBUTES } from "~/app/services/game/progress";

import type { Play } from "./play";

import { itemName } from "./items";
import { improvedText } from "./magic-texts";
import { promptText } from "./prompts";
import { worldNotice } from "./world-words";

/** The texts about a piece of gear that is about to break, and about one that broke. */
const GEAR_NOTICES = {
	worn: { sword: "wornSword", armor: "wornArmor", shield: "wornShield" },
	lost: { sword: "lostSword", armor: "lostArmor", shield: "lostShield" },
} as const satisfies Record<string, Record<GearKind, string>>;

/** The events about the job taken from the Guild. */
const JOB_NEWS: ReadonlyArray<GameEvent["kind"]> = ["job-ready", "job-failed"];

/** How long a notice stays, in seconds. */
const NOTICE_TIME = 5;

/** How long a notice keeps the place of the prompt from another one, in seconds. */
const NOTICE_LEAST = 1.5;

/** What was picked up, each thing with its rank. */
function lootText(t: I18n["t"], items: ReadonlyArray<Item>): string {
	let list = items.map((item) => {
		let name = itemName(t, item);
		if (item.type === "part") return name;
		let rarity = t(`items.rarities.${item.rarity}`);
		return t("belongings.notices.found", { item: name, rarity });
	});
	return t("belongings.notices.looted", { list: list.join(", ") });
}

/** The notices of one page, one at a time. */
export class Notices {
	/** The one on the page. Its text is written each time it is shown, so it follows a change of language. */
	current: { text: () => string; left: number; prompt: string | null } | null = null;
	/** Where the character was when the last events were read. */
	#whereabouts = "";
	#attributes: Attributes | null = null;
	#hadBag = false;
	/** Whether a new character was already told what the town is. */
	#knowsTown = false;
	#play: Play;

	/** Tells what happens in the game of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Starts to follow a playthrough from how it is now. */
	follow(engine: Game): void {
		let { place, floor, progress } = engine;
		this.#attributes = progress.attributes;
		this.#whereabouts = `${place} ${floor}`;
		this.#knowsTown = progress.day > 1 || progress.deepest > 0;
	}

	/** Shows a notice for a few seconds, in the place of the prompt the player is reading. */
	say(text: () => string): void {
		let { engine, t } = this.#play;
		this.current = { text, left: NOTICE_TIME, prompt: promptText(t, engine) };
		void this.#play.update();
	}

	/** Takes the notice away. */
	clear(): void {
		this.current = null;
	}

	/**
	 * Tells what happened in the last steps. A notice is about the place it was given in, so moving to
	 * another one clears it before the new place says anything.
	 */
	react(events: ReadonlyArray<GameEvent>): void {
		let { engine } = this.#play;
		let now = `${engine.place} ${engine.floor}`;
		if (now !== this.#whereabouts && this.current !== null) {
			this.clear();
			void this.#play.update();
		}
		this.#whereabouts = now;
		this.#tell(events);
		for (let { kind } of events) {
			if (kind === "fallen") this.#hadBag = engine.progress.bags.length > 0;
			if (kind === "prayed") this.#attributes = engine.progress.attributes;
		}
	}

	/** Tells which spell just improved. */
	reactToSpells(events: ReadonlyArray<SpellEvent>): void {
		let improved = events.filter(({ kind }) => kind === "improved").at(-1);
		if (improved !== undefined) this.say(() => improvedText(this.#play.t, improved));
	}

	/** Counts the time the notice has been on the page, which ends sooner next to something else to use. */
	pass(seconds: number): void {
		if (this.current === null) return;
		let { engine, t } = this.#play;
		this.current.left -= seconds;
		let prompt = engine.place === "floor" ? null : promptText(t, engine);
		let isOld = this.current.left < NOTICE_TIME - NOTICE_LEAST;
		let isElsewhere = isOld && prompt !== null && prompt !== this.current.prompt;
		if (this.current.left > 0 && !isElsewhere) return;
		this.clear();
		void this.#play.update();
	}

	/**
	 * Shows the last thing worth telling, with the news about the Guild's job after it: both often come
	 * in the same moment, as when a night ends the job's last day.
	 */
	#tell(events: ReadonlyArray<GameEvent>): void {
		let told: { main: () => string; job: () => string } = { main: () => "", job: () => "" };
		let found = events.flatMap(({ item, kind }) => (kind === "looted" ? (item ?? []) : []));
		if (found.length > 0) told.main = () => lootText(this.#play.t, found);
		for (let event of events) {
			let text = this.#textOf(event);
			if (text !== null) told[JOB_NEWS.includes(event.kind) ? "job" : "main"] = text;
		}
		if (told.main() === "" && told.job() === "") return;
		this.say(() => {
			let main = told.main();
			let job = told.job();
			if (main === "" || job === "") return main + job;
			return `${main.replace(/\.$/, "")}. ${job}`;
		});
	}

	/** The words for an event, or null for the ones that speak for themselves. */
	#textOf({ item, kind, piece }: GameEvent): (() => string) | null {
		let { engine, t } = this.#play;
		let ofWorld = worldNotice(engine, { kind });
		if (ofWorld !== null) return () => ofWorld(t);
		switch (kind) {
			case "worn":
			case "lost": {
				if (piece === undefined) {
					if (item === undefined) return null;
					return () => t(`belongings.notices.${kind}`, { item: itemName(t, item) });
				}
				let key = GEAR_NOTICES[kind][piece];
				return () => t(`notices.${key}`);
			}
			case "full":
				if (item === undefined) return () => t("belongings.notices.pouchFull");
				return () => t("belongings.notices.full", { item: itemName(t, item) });
			case "recalling":
			case "interrupted":
			case "recalled":
				return () => t(`notices.${kind}`);
			case "slept": {
				let { day } = engine.progress;
				return () => t("notices.slept", { day });
			}
			case "unmoved": {
				let { god } = engine.progress;
				if (god === null) return () => t("notices.godless");
				return () => t("notices.unmoved", { god: t(`gods.${god}.name`) });
			}
			case "chosen": {
				let { god } = engine.progress;
				return god === null ? null : () => t("notices.chosen", { god: t(`gods.${god}.name`) });
			}
			case "job-ready": {
				let day = engine.progress.jobs.taken?.due;
				return day === undefined ? null : () => t("notices.jobReady", { day });
			}
			case "job-failed":
				return () => t("notices.jobFailed");
			case "bag":
				return () => t("notices.bag");
			case "opened":
				return () => t("notices.opened");
			case "rested":
				return () => t("notices.rested");
			case "arrived": {
				let { floor, room } = engine;
				let hasFire = room.fixtures.some((fixture) => fixture.kind === "campfire");
				return () => t(hasFire ? "notices.camp" : "notices.floor", { floor });
			}
			case "closed":
				return () => t("closed");
			case "door":
				if (this.#knowsTown || engine.place !== "town") return null;
				this.#knowsTown = true;
				return () => t("notices.town");
			case "rescued": {
				let key = this.#hadBag ? ("notices.rescuedBag" as const) : ("notices.rescued" as const);
				return () => t(key);
			}
			case "prayed": {
				let grown = ATTRIBUTES.filter(
					(name) => engine.progress.attributes[name] > (this.#attributes?.[name] ?? 0),
				);
				let list = () => grown.map((name) => `${t(`attributes.${name}`)} ▲`).join(", ");
				let { god } = engine.progress;
				if (god === null) return () => t("notices.grewAlone", { list: list() });
				return () => t("notices.grew", { god: t(`gods.${god}.name`), list: list() });
			}
			default:
				return null;
		}
	}
}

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
import type { GameEvent, GearKind, Item, Progress } from "~/app/services/game/types";
import type { Voice } from "~/resources/art/voices";

import { isEquipment, isTrophy } from "~/app/services/game/items";

import type { Play } from "./play";

import { companyNews } from "./company-words";
import { noticeText, rescueText } from "./economy/news";
import { featLeft, missionHere, newsText } from "./growth-words";
import { bestiaryNotice } from "./hearsay-words";
import { itemName } from "./items";
import { improvedText } from "./magic-texts";
import { neighborhoodNotice } from "./neighborhood";
import { heardText, othersNotice } from "./others-words";
import { promptText } from "./prompts";
import { requestNotice } from "./requests";
import { metText, nemesisText } from "./rivals";
import { trackText } from "./story-words";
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

/** Letters of a notice somebody reads in a second while they look around, which keeps a long one longer. */
const READS = 16;

/** How long a notice keeps the place of the prompt from another one, in seconds. */
const NOTICE_LEAST = 1.5;

/** What was picked up, each thing with its rank, and what a gem is for until the smith explains it. */
function lootText(
	t: I18n["t"],
	items: ReadonlyArray<Item>,
	{ knowsGems }: Pick<Progress, "knowsGems">,
): string {
	let list = items.map((item) => {
		let name = itemName(t, item);
		if (!isEquipment(item)) return name;
		let rarity = t(`items.rarities.${item.rarity}`);
		return t("belongings.notices.found", { item: name, rarity });
	});
	let looted = t("belongings.notices.looted", { list: list.join(", ") });
	let isNews = !knowsGems && items.some(({ type }) => type === "gem");
	return isNews ? `${looted} ${t("gems.first")}` : looted;
}

/** A text that ends as a sentence, so another can follow it. */
function closed(text: string): string {
	return /[.!?]$/.test(text) ? text : `${text}.`;
}

/**
 * What the notices of a morning say, with every letter that came in one short sentence at the end. A payment
 * missed right before the bank takes the piece back goes untold, since nothing is owed for that loan.
 */
function morningTexts(t: I18n["t"], events: ReadonlyArray<GameEvent>): string[] {
	let news = events.flatMap(({ morning }) => morning ?? []);
	let texts = news.flatMap((one, index) => {
		let isOver = one.kind === "missed" && news[index + 1]?.kind === "seized";
		return one.kind === "letter" || isOver ? [] : noticeText(t, one);
	});
	let count = news.filter(({ kind }) => kind === "letter").length;
	return count === 0 ? texts : [...texts, t("economy.notices.letters", { count })];
}

/** How many coins a chest had, for one with no piece of equipment to tell about. */
function chestNotice({ coins, kind }: GameEvent): ((t: I18n["t"]) => string) | null {
	if (kind !== "unlocked" || coins === undefined) return null;
	return (t) => t("notices.chest", { coins });
}

/** What is told of a whole floor, or of its hall, which is the same every time. */
const OF_FLOORS = {
	horde: "world.notices.horde",
	"horde-gone": "world.notices.hordeGone",
	contained: "economy.notices.contained",
	freed: "economy.notices.freed",
} as const;

/** Whether something happened to a whole floor, or to its hall. */
function isOfFloor(kind: GameEvent["kind"]): kind is keyof typeof OF_FLOORS {
	return Object.hasOwn(OF_FLOORS, kind);
}

/** What is on the page. */
export interface Notice {
	text: () => string;
	/** Whose words they are, which the frame around them tells. */
	voice: Voice;
	/** How long it stays, and how long it has been there, in seconds. */
	left: number;
	age: number;
	/** The prompt it took the place of. */
	prompt: string | null;
}

/** The notices of one page, one at a time. */
export class Notices {
	/** The one on the page. Its text is written each time it is shown, so it follows a change of language. */
	current: Notice | null = null;
	/** Where the character was when the last events were read. */
	#whereabouts = "";
	#hadBag = false;
	/** Whether the fall that ends this trip also lost the mission. */
	#lostMission = false;
	/** Whether a new character was already told what the town is. */
	#knowsTown = false;
	/** The words for a trophy or a guardian, which stay in front of what is told while on the page. */
	#won: (() => string) | null = null;
	#play: Play;

	/** Tells what happens in the game of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Starts to follow a playthrough from how it is now. */
	follow(engine: Game): void {
		let { place, floor, progress } = engine;
		this.#whereabouts = `${place} ${floor}`;
		this.#knowsTown = progress.day > 1 || progress.deepest > 0;
	}

	/** Shows a notice for a few seconds, in the place of the prompt the player is reading. */
	say(text: () => string, voice: Voice = "game"): void {
		let { engine, t } = this.#play;
		let left = Math.max(NOTICE_TIME, text().length / READS);
		this.current = { text, voice, left, age: 0, prompt: promptText(t, engine) };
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
		}
	}

	/** Tells which spell just improved, and that one had nobody to raise. */
	reactToSpells(events: ReadonlyArray<SpellEvent>): void {
		let improved = events.filter(({ kind }) => kind === "improved").at(-1);
		if (improved !== undefined) this.say(() => improvedText(this.#play.t, improved));
		else if (events.some(({ kind }) => kind === "no-fallen"))
			this.say(() => this.#play.t("magic.nobodyToRaise"));
	}

	/**
	 * Counts the time the notice has been on the page, which ends sooner next to something else to use. It
	 * waits while somebody talks, since their window takes its place.
	 */
	pass(seconds: number): void {
		let { engine, t } = this.#play;
		if (this.current === null || engine.speech !== null) return;
		this.current.left -= seconds;
		this.current.age += seconds;
		let prompt = engine.place === "floor" ? null : promptText(t, engine);
		let isOld = this.current.age > NOTICE_LEAST;
		let isElsewhere = isOld && prompt !== null && prompt !== this.current.prompt;
		if (this.current.left > 0 && !isElsewhere) return;
		this.clear();
		void this.#play.update();
	}

	/**
	 * Shows the last thing worth telling, with the news of the bank, the artisans and the Guild's job after
	 * it: they often come in the same moment, as when a night ends the job's last day.
	 */
	#tell(events: ReadonlyArray<GameEvent>): void {
		let told: Record<"main" | "job", () => string> = { main: () => "", job: () => "" };
		if (this.current === null) this.#won = null;
		let trophy = events.find(({ kind }) => kind === "trophy")?.item;
		if (trophy !== undefined)
			this.#won = () =>
				this.#play.t("story.notices.trophy", { item: itemName(this.#play.t, trophy) });
		let piece = events.find(({ kind }) => kind === "set-piece")?.item;
		if (piece !== undefined) {
			this.#won = () =>
				this.#play.t("story.notices.setPiece", { item: itemName(this.#play.t, piece) });
		}
		let isAnswered = events.some(({ kind }) => kind === "answered");
		if (isAnswered) this.#won = () => this.#play.t("world.notices.answered");
		let found = events
			.flatMap(({ item, kind }) => (kind === "looted" ? (item ?? []) : []))
			.filter((item) => this.#won === null || !isEquipment(item) || !isTrophy(item));
		let company = companyNews(this.#play.t, events);
		if (company.length > 0) told.main = () => companyNews(this.#play.t, events).join(" ");
		if (found.length > 0)
			told.main = () => lootText(this.#play.t, found, this.#play.engine.progress);
		for (let event of events) {
			let { engine } = this.#play;
			let asked =
				othersNotice(engine, event) ??
				requestNotice(event) ??
				neighborhoodNotice(engine, event) ??
				bestiaryNotice(event) ??
				chestNotice(event);
			let text = asked === null ? this.#textOf(event) : () => asked(this.#play.t);
			if (text !== null) told[JOB_NEWS.includes(event.kind) ? "job" : "main"] = text;
		}
		let news = () => {
			let mornings = morningTexts(this.#play.t, events);
			return [told.main(), ...mornings, told.job()].filter((text) => text !== "");
		};
		if (trophy === undefined && piece === undefined && !isAnswered && news().length === 0) return;
		let won = this.#won;
		this.say(() => {
			let texts = won === null ? news() : [won(), ...news()];
			return texts.map((text, at) => (at < texts.length - 1 ? closed(text) : text)).join(" ");
		});
	}

	/** The words for an event, or null for the ones that speak for themselves. */
	#textOf({
		bill,

		item,
		kind,
		news,
		piece,
		potions,
		rival,
	}: GameEvent): (() => string) | null {
		let { engine, t } = this.#play;
		let ofWorld = worldNotice(engine, { kind });
		if (kind === "arrived") {
			let { floor, progress, room } = engine;
			let hasFire = room.fixtures.some((fixture) => fixture.kind === "campfire");
			let key = hasFire ? ("notices.camp" as const) : ("notices.floor" as const);
			return () => {
				let mission = missionHere(t, progress, floor);
				let place = ofWorld === null ? t(key, { floor }) : ofWorld(t);
				let track = trackText(t, engine);
				return [place, mission, track, heardText(t, engine)]
					.flatMap((text) => text ?? [])
					.map((text, at, all) => (at < all.length - 1 ? closed(text) : text))
					.join(" ");
			};
		}
		if (ofWorld !== null) return () => ofWorld(t);
		if (isOfFloor(kind)) return () => t(OF_FLOORS[kind]);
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
			case "returned": {
				let returned = engine.speech?.returned;
				let person = engine.speech?.person;
				if (returned === undefined || person === undefined) return null;
				let key = returned.isWaiting ? ("kept" as const) : ("returned" as const);
				return () =>
					t(`economy.notices.${key}`, {
						item: itemName(t, returned.item),
						name: t(`people.${person}.name`),
					});
			}
			case "recalling":
			case "interrupted":
			case "recalled":
				return () => t(`notices.${kind}`);
			case "slept": {
				let { day } = engine.progress;
				return () => t("notices.slept", { day });
			}
			case "unmoved": {
				let { progress } = engine;
				let { god } = progress;
				if (god === null) return null;
				return () => {
					let need = featLeft(t, progress);
					let name = t(`gods.${god}.name`);
					if (need === null) return t("notices.unmoved", { god: name });
					return t("growth.feats.reminder", { god: name, need });
				};
			}
			case "chosen": {
				let { god } = engine.progress;
				if (god === null || engine.errand !== null) return null;
				return () => t("notices.chosen", { god: t(`gods.${god}.name`) });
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
			case "alms":
				return () => t("beginning.altar.alms", { count: potions ?? 0 });
			case "beheld":
				return () => t("beginning.altar.beheld");
			case "closed":
				return () => t("closed");
			case "door":
				if (this.#knowsTown || engine.place !== "town" || engine.errand !== null) return null;
				this.#knowsTown = true;
				return () => t("notices.town");
			case "rescued": {
				let key = this.#hadBag ? ("notices.rescuedBag" as const) : ("notices.rescued" as const);
				let paid = bill?.coins ?? 0;
				let debt = engine.progress.economy.guildDebt;
				let lostMission = this.#lostMission;
				this.#lostMission = false;
				return () =>
					[
						t(key),
						rival === undefined ? "" : nemesisText(t, rival),
						rescueText(t, { debt, paid }),
						lostMission ? t("growth.mission.again") : "",
					]
						.filter((text) => text !== "")
						.join(" ");
			}
			case "rival-met":
				return rival === undefined ? null : () => metText(t, rival);
			case "growth":
				this.#lostMission ||= news?.kind === "mission-lost" && news.reason === "fallen";
				if (news === undefined || newsText(t, news) === null) return null;
				return () => newsText(this.#play.t, news) ?? "";
			case "saved":
				return () => t("growth.saved");
			default:
				return null;
		}
	}
}

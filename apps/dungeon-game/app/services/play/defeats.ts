/**
 * The message as a foe with a name falls: who it was, its title, and what came back or who asked for it.
 * It shows for about three seconds over the game, one after another, and moves out of the way of the
 * character. It lives on the page alone, so a playthrough opened again never repeats it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { GameEvent } from "~/app/services/game/types";

import { hasBar } from "~/app/services/game/foes/bosses";

import type { Play } from "./play";

import { bossNames, queenName } from "./boss-bar";
import { statusOf } from "./hud-layout";
import { goodsText, titleLine } from "./rivals";

/** How long a message stays, and how long it takes to go, in seconds. */
export const DEFEAT_TIME = { stays: 3.2, leaves: 0.3 } as const;

/** The most things that came back told one by one, which is what can be read in that time. */
const TOLD = 2;

/** What stays free around the character, in units of the game, and over the message, in its own pixels. */
const APART = { side: 12, above: 32, below: 6, over: 18, under: 4 } as const;

/** The words of a message. */
export interface DefeatWords {
	fell: string;
	title: string | null;
	note: string | null;
	/** The note in one short line, for a screen with no room for the whole of it. */
	brief?: string;
}

/** The words for the fall of a foe with a name, or null for any other event. They follow a change of language. */
export function defeatWords({
	kind,
	request,
	rival,
	species,
	veteran,
}: GameEvent): ((t: I18n["t"]) => DefeatWords) | null {
	if (kind === "rival-beaten" && rival !== undefined) {
		let { count, items } = rival.holds;
		let things = items.length + (count > 0 ? 1 : 0);
		return (t) => {
			let told = t("rivals.banner.goods", { goods: goodsText(t, rival.holds) });
			let brief = things > 1 ? t("rivals.banner.many", { count: things }) : told;
			let fell = t("rivals.banner.fell", { name: rival.name });
			return { fell, title: titleLine(t, rival), note: things > TOLD ? brief : told, brief };
		};
	}
	if (kind === "wanted-beaten" && request?.goal.kind === "foe") {
		let { floor, from, goal } = request;
		return (t) => ({
			fell: t("rivals.banner.fell", { name: goal.name }),
			title: titleLine(t, { ...goal, floor }),
			note: t("rivals.banner.tell", { from: t(`people.${from}.name`) }),
		});
	}
	if (kind === "veteran-beaten" && veteran !== undefined) {
		return (t) => ({
			fell: t("rivals.banner.fell", { name: veteran.name }),
			title: titleLine(t, veteran),
			note: null,
		});
	}
	if (kind === "tiamat-gone") {
		return (t) => {
			let { name, title } = queenName(t);
			return { fell: t("rivals.banner.fell", { name }), title, note: null };
		};
	}
	let isOfBar = kind === "boss-gone" || kind === "king-gone" || kind === "lord-gone";
	if (isOfBar && species !== undefined && hasBar(species)) {
		return (t) => {
			let { name, title } = bossNames(t)[species];
			return { fell: t("rivals.banner.fell", { name }), title, note: null };
		};
	}
	return null;
}

/** A band of the window, from its top to its bottom, in CSS pixels. */
interface Band {
	top: number;
	bottom: number;
}

/**
 * Where a message goes: the first of its places that leaves the character in sight, or the one it is in while
 * that still does. Null while the character is in the way of all of them.
 */
export function placeFor(
	tops: ReadonlyArray<number>,
	{ before, height, hero }: { before: number | null; height: number; hero: Band | null },
): number | null {
	let isFree = (top: number) => hero === null || top + height <= hero.top || top >= hero.bottom;
	if (before !== null && tops.includes(before) && isFree(before)) return before;
	return tops.find(isFree) ?? null;
}

/** The messages of one page. */
export class Defeats {
	/** The one on the page. */
	current: { id: number; words: (t: I18n["t"]) => DefeatWords; age: number } | null = null;
	/** Whether it has to be short to leave the character in sight. */
	isBrief = false;
	/** Where it starts from the top of the page, in CSS pixels; null hides it, still measured. */
	top: number | null = null;
	/** The element with the message, measured to find it a place. */
	node: HTMLElement | null = null;
	#next: ((t: I18n["t"]) => DefeatWords)[] = [];
	#made = 0;
	/** Whether the character was in the way of every place, which holds the message until they move. */
	#isWaiting = false;
	#play: Play;

	/** Belongs to the game of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Whether the message is about to go. */
	get isLeaving(): boolean {
		return this.current !== null && this.current.age > DEFEAT_TIME.stays - DEFEAT_TIME.leaves;
	}

	/** Forgets every message, as another playthrough opens. */
	clear(): void {
		this.current = null;
		this.#isWaiting = false;
		this.#next = [];
	}

	/** Lines up the foes with a name that have just fallen. */
	react(events: ReadonlyArray<GameEvent>): void {
		this.#next.push(...events.flatMap((event) => defeatWords(event) ?? []));
	}

	/** Moves on by some seconds of play, and renders the page again only on a change. A conversation holds it. */
	pass(seconds: number): void {
		let before = [this.current, this.isLeaving, this.top, this.isBrief];
		if (this.#play.engine.speech === null) {
			if (this.current !== null && !this.#isWaiting) this.current.age += seconds;
			if (this.current !== null && this.current.age >= DEFEAT_TIME.stays) this.current = null;
			let words = this.current === null ? this.#next.shift() : undefined;
			if (words !== undefined) {
				this.current = { id: ++this.#made, words, age: 0 };
				this.top = null;
				this.isBrief = false;
			}
		}
		if (this.current !== null) this.top = this.#placeNow();
		let now = [this.current, this.isLeaving, this.top, this.isBrief];
		if (now.some((one, index) => one !== before[index])) void this.#play.update();
	}

	/** Where the message goes now: clear of the map, over the texts at the bottom, or else over the map. */
	#placeNow(): number | null {
		let { engine, renderer, stage } = this.#play;
		let { root, view } = stage;
		if (this.node?.isConnected !== true || root === null || renderer === null || view === null)
			return null;
		let { box, unit } = view;
		let style = getComputedStyle(root);
		let pixel = Number.parseFloat(style.getPropertyValue("--pixel")) || 1;
		let height = this.node.offsetHeight;
		let half = this.node.offsetWidth / 2;
		let middle = box.width / 2;
		let { height: status, map } = statusOf(engine, renderer.hudOf(engine), renderer.hudUnit);
		let isUnderMap = map !== null && middle + half > map.left;
		let texts = root.querySelector("footer")?.getBoundingClientRect().top ?? box.bottom;
		let over = status + APART.over * pixel;
		let top = Math.round(box.top + over);
		let high = isUnderMap ? Math.round(box.top + Math.max(over, map!.bottom)) : top;
		let low = Math.round(Math.min(box.bottom, texts) - APART.under * pixel - height);
		let origin = renderer.originOf(engine);
		let x = box.left + (origin.x + engine.hero.x) * unit;
		let y = box.top + (origin.y + engine.hero.y) * unit;
		let far = Math.abs(x - (box.left + middle));
		let isBeside = far > half + APART.side * unit;
		let hero = { top: y - APART.above * unit, bottom: y + APART.below * unit };
		let tops = [high, ...(low > high ? [low] : []), top];
		let place = placeFor(tops, {
			before: this.top,
			height,
			hero: isBeside ? null : hero,
		});
		this.#isWaiting = place === null;
		this.isBrief ||= this.#isWaiting;
		return place;
	}
}

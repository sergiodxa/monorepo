/**
 * The notice board of the Guild under way: whose paper the player looks at, the question before hiring or
 * dismissing them, and what the board says after it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { CompanionId } from "~/app/services/game/companions/cast";
import type { Offer } from "~/app/services/game/companions/hiring";

import { dismiss, hire, offersToday } from "~/app/services/game/companions/hiring";

import type { Play } from "./play";

import { refusalText, SHARE } from "./company-words";
import { pointAt } from "./focus";

/** What the player is asked before a contract begins or ends. */
export interface HiringQuestion {
	title: string;
	note: string;
	cancel: string;
	confirm: string;
}

/** The notice board of one page. */
export class HiringDesk {
	/** What just happened, written each time it is shown so it follows a change of language. */
	says: () => string = () => "";
	/** Whose paper the player looks at, or null for the first one. */
	#chosen: CompanionId | null = null;
	/** Who the question is about, kept while it is on the page. */
	#asked: { who: CompanionId; isHired: boolean } | null = null;
	#play: Play;

	/** Reads the board for a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Everyone on the board now. */
	get offers(): Offer[] {
		return offersToday(this.#play.engine);
	}

	/** Whose paper is open, or null on an empty board. */
	get chosen(): Offer | null {
		let { offers } = this;
		return offers.find(({ who }) => who === this.#chosen) ?? offers[0] ?? null;
	}

	/** What is asked before a contract begins or ends, or null while nothing is. */
	get question(): HiringQuestion | null {
		let { t } = this.#play;
		let offer = this.offers.find(({ who }) => who === this.#asked?.who);
		if (offer === undefined || this.#asked === null) return null;
		let name = t(`people.${offer.who}.name`);
		let { price } = offer;
		let kind = this.#asked.isHired ? ("dismiss" as const) : ("ask" as const);
		let title = t(`company.${kind}.title`, { name });
		let [cancel, confirm] = [t(`company.${kind}.cancel`), t(`company.${kind}.confirm`)];
		if (kind === "dismiss") {
			let note = iife(() => {
				if (offer.isGuest) return t("company.dismiss.guestNote");
				if (offer.who === "noa") return t("company.forerunner.dismiss", { price });
				return t("company.dismiss.note", { price });
			});
			return { title, cancel, confirm, note };
		}
		return { title, cancel, confirm, note: t("company.ask.note", { price, share: SHARE }) };
	}

	/** Steps up to the board. */
	open(): void {
		this.#chosen = null;
		this.#asked = null;
		let isBelow = this.#play.engine.place === "floor";
		this.says = () => this.#play.t(isBelow ? "company.greetingBelow" : "company.greeting");
	}

	/** Steps away, and lets the game go on. */
	leave(): void {
		this.#asked = null;
		this.#play.engine.closeBoard();
		void this.#play.update();
	}

	/** Opens the paper of somebody. */
	show(id: string): void {
		let next = this.offers.find(({ who }) => who === id);
		if (next === undefined || next.who === this.chosen?.who) return;
		this.#chosen = next.who;
		void this.#play.update();
	}

	/** Uses the paper of somebody, answering whether there is something to ask; if not, it says why. */
	press(id: string): boolean {
		let { engine, t } = this.#play;
		let offer = this.offers.find(({ who }) => who === id);
		if (offer === undefined) return false;
		this.#chosen = offer.who;
		if (offer.refusal !== null) {
			this.#refuse(() => refusalText(t, offer, engine.progress) ?? "");
			return false;
		}
		this.#asked = { who: offer.who, isHired: offer.isHired };
		return true;
	}

	/** Does what was asked, once. */
	confirm(): void {
		let { engine, t } = this.#play;
		let asked = this.#asked;
		this.#asked = null;
		if (asked === null) return;
		let { isHired, who } = asked;
		let name = t(`people.${who}.name`);
		let isGuest = this.offers.some((one) => one.who === who && one.isGuest);
		let isDone = isHired ? dismiss(engine, who) : hire(engine, who) === null;
		if (!isDone) {
			this.#refuse(() => t("company.refusals.away", { name }));
			return;
		}
		let done = isGuest ? ("guestDone" as const) : ("done" as const);
		let hired = engine.place === "floor" ? ("joined" as const) : ("done" as const);
		this.says = () => t(isHired ? `company.dismiss.${done}` : `company.ask.${hired}`, { name });
		this.#play.sounds.play(isHired ? "equip" : "company-hired", 0.6);
		this.#play.playthrough.save();
		void this.#play.update().then(() => {
			let there = this.offers.find((one) => one.who === who) ?? this.offers[0];
			if (there !== undefined) pointAt(there.who);
		});
	}

	/** Says why nothing changed. */
	#refuse(says: () => string): void {
		this.says = says;
		this.#play.sounds.play("refuse", 0.4);
		void this.#play.update();
	}
}

/**
 * The visit under way at the bank or the workshop: the part that is open, the commission being prepared,
 * what the keeper just said, and the deal waiting for an answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ArtisanId } from "~/app/services/game/economy/state";
import type { VisitId } from "~/app/services/game/homes";

import { ARTISANS } from "~/app/services/game/economy/state";

import type { Play } from "../play";

import { keepOffer, pointAt } from "../focus";

import type { Action, Ask, Dealing, Desk, Step, Visitor } from "./dealing";
import type { Drafts } from "./workshop-desk";

import { bankDesks, sellAllToBank } from "./bank-desk";
import { Browsing } from "./browsing";
import { refusalText } from "./dealing";
import { endVisit, visitOf } from "./place";
import { markedOf } from "./selling";
import { newDrafts, workshopDesks } from "./workshop-desk";

/** Whoever attends a part of the bank or the workshop. */
export type EconomyKeeper = "bank" | ArtisanId;

/** What is going on at the counter now. */
interface Current {
	place: VisitId;
	/** Where the pointer is, and what is marked to be sold. */
	browsing: Browsing;
	drafts: Drafts;
	/** The list a choice of the commission is made from, or null for the commission itself. */
	step: Step | null;
	/** Written each time it is shown, so it follows a change of language. */
	says: () => string;
	/** The deal waiting for an answer. */
	asked: Extract<Action, { kind: "do" }> | null;
}

/** The bank or the workshop of one page, while the character is at one. */
export class Visit {
	current: Current | null = null;
	#play: Play;

	/** Attends the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** What the place offers now, by parts. */
	get desks(): Desk[] {
		if (this.current === null) return [];
		let { drafts, place, step } = this.current;
		let visitor = this.#visitor;
		return place === "bank" ? bankDesks(visitor) : workshopDesks(visitor, drafts, step);
	}

	/** Who the offers are worked out for. */
	get #visitor(): Visitor {
		let { engine, t } = this.#play;
		let { bank, priceRate, progress: patron, seed } = engine;
		return { t, seed, patron, bank, priceRate };
	}

	/** The part in sight. */
	get desk(): Desk | undefined {
		return this.desks.find(({ id }) => id === this.current?.browsing.section);
	}

	/** Who attends the part that is open. */
	get keeper(): EconomyKeeper {
		let section = this.current?.browsing.section;
		return ARTISANS.find((artisan) => artisan === section) ?? "bank";
	}

	/** The name of whoever attends; below ground, of the place. */
	get name(): string {
		let { engine, t } = this.#play;
		if (engine.bank !== "town") return t(`economy.below.${engine.bank}.name`);
		return t(`economy.keepers.${this.keeper}.name`);
	}

	/** What is asked before the deal waiting for an answer. */
	get question(): Ask | undefined {
		return this.current?.asked?.ask;
	}

	/** Goes to the place the character is at. A debt behind or a finished piece opens its part first. */
	open(): void {
		let { engine } = this.#play;
		let place = visitOf(engine);
		if (place === null) return;
		let patron = engine.progress;
		let { artisans, loans } = patron.economy;
		let done = ARTISANS.find((one) => (artisans[one].order?.ready ?? Infinity) <= patron.day);
		let isLate = loans.some(({ late }) => late > 0);
		let first: string = isLate ? "debts" : "savings";
		if (place === "workshop") first = done ?? "smith";
		this.current = {
			place,
			browsing: new Browsing(this.#play, first, () => this.#turn()),
			drafts: newDrafts(patron),
			step: null,
			says: () => this.#greeting(),
			asked: null,
		};
	}

	/** Goes back one step: from a list to the commission, and from a part to the bar. Answers whether there was one. */
	stepBack(): boolean {
		let { current } = this;
		if (current === null) return false;
		let { step } = current;
		if (step === null) return current.browsing.stepOut();
		current.step = null;
		void this.#play.update().then(() => pointAt(`open:${step}`));
		return true;
	}

	/** Leaves the place, and lets the game go on. */
	leave(): void {
		endVisit(this.#play.engine);
		this.current = null;
		void this.#play.update();
	}

	/** Does what an offer says at once, marks one that is sold with others, or answers that it asks first. */
	press(id: string): "asks" | "done" {
		let { desk } = this;
		let offer = desk?.offers.find((one) => one.id === id);
		if (this.current === null || offer === undefined) return "done";
		if (desk?.isSale === true && offer.reason === null) {
			this.current.browsing.toggle(id);
			return "done";
		}
		return this.#consider(offer);
	}

	/** Asks before selling everything that is marked, all at once. */
	sellMarked(): "asks" | "done" {
		if (this.current === null) return "done";
		let marked = markedOf(this.desk?.offers ?? [], this.current.browsing.marks);
		let sale = sellAllToBank(this.#visitor, marked);
		if (sale !== undefined) return this.#consider(sale);
		this.#play.sounds.play("refuse", 0.5);
		return "done";
	}

	/** Leaves a deal waiting for an answer, or does at once what asks nothing. */
	#consider({ action, reason }: Dealing): "asks" | "done" {
		if (this.current !== null && action.kind === "do") {
			if (action.ask !== undefined && reason === null) {
				this.current.asked = action;
				return "asks";
			}
			this.#carryOut(action);
		} else if (action.kind !== "do") this.#prepare(action, reason);
		return "done";
	}

	/** Goes ahead with the deal that was waiting for an answer. */
	confirm(): void {
		let action = this.current?.asked ?? null;
		if (action !== null) this.#carryOut(action);
	}

	/** Starts another part from its beginning, where whoever attends it greets. */
	#turn(): void {
		if (this.current === null) return;
		this.current.step = null;
		this.current.says = () => this.#greeting();
	}

	/** What whoever attends says first. */
	#greeting(): string {
		let { engine, t } = this.#play;
		if (engine.bank !== "town") return t(`economy.below.${engine.bank}.greeting`);
		return t(`economy.keepers.${this.keeper}.greeting`);
	}

	/** Opens a list, or takes a choice from the one open. */
	#prepare(action: Exclude<Action, { kind: "do" }>, reason: string | null): void {
		let { current } = this;
		let { sounds } = this.#play;
		if (current === null) return;
		if (reason !== null) {
			sounds.play("refuse", 0.5);
			current.says = () => reason;
			void this.#play.update();
			return;
		}
		sounds.play("accept", 0.4);
		if (action.kind === "open") {
			current.step = action.step;
			void this.#play.update().then(() => current.browsing.start());
			return;
		}
		let artisan = ARTISANS.find((one) => one === current.browsing.section);
		if (artisan !== undefined) current.drafts[artisan] = action.draft;
		let { step } = current;
		if (!action.stays) current.step = null;
		void this.#play.update().then(() => (action.stays ? keepOffer() : pointAt(`open:${step}`)));
	}

	/** Does a deal and keeps the playthrough, or has the keeper say why it cannot be done. */
	#carryOut({ run, sound, thanks }: Extract<Action, { kind: "do" }>): void {
		let { current } = this;
		if (current === null) return;
		let { engine, playthrough, sounds, t } = this.#play;
		let { keeper } = this;
		let refusal = run(engine.progress);
		current.asked = null;
		if (refusal === null) {
			if (this.desk?.isSale === true) current.browsing.marks.clear();
			sounds.play(sound, 0.6);
			current.says = () => thanks;
			playthrough.save();
		} else {
			sounds.play("refuse", 0.5);
			current.says = () =>
				refusal === "no-coins" ? t(`economy.keepers.${keeper}.refused`) : refusalText(t, refusal);
		}
		void this.#play.update().then(() => current.browsing.settle());
	}
}

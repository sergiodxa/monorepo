/**
 * The visit under way at the bank: the part that is open, what the keeper just said, and the deal waiting for an
 * answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Play } from "../play";

import type { Action, Ask, Dealing, Desk, Visitor } from "./dealing";

import { bankDesks, sellAllToBank } from "./bank-desk";
import { Browsing } from "./browsing";
import { refusalText } from "./dealing";
import { endVisit, visitOf } from "./place";
import { markedOf } from "./selling";

/** What is going on at the counter now. */
interface Current {
	/** Where the pointer is, and what is marked to be sold. */
	browsing: Browsing;
	/** Written each time it is shown, so it follows a change of language. */
	says: () => string;
	/** The deal waiting for an answer. */
	asked: Action | null;
}

/** The bank of one page, while the character is at one. */
export class Visit {
	current: Current | null = null;
	#play: Play;

	/** Attends the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** What the bank offers now, by parts. */
	get desks(): Desk[] {
		return this.current === null ? [] : bankDesks(this.#visitor);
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

	/** The name of whoever attends; below ground, of the place. */
	get name(): string {
		let { engine, t } = this.#play;
		if (engine.bank !== "town") return t(`economy.below.${engine.bank}.name`);
		return t("economy.keepers.bank.name");
	}

	/** What is asked before the deal waiting for an answer. */
	get question(): Ask | undefined {
		return this.current?.asked?.ask;
	}

	/** Goes to the counter the character is at. A debt behind opens its part first. */
	open(): void {
		let { engine } = this.#play;
		if (visitOf(engine) === null) return;
		let { loans } = engine.progress.economy;
		let isLate = loans.some(({ late }) => late > 0);
		let first = isLate ? "debts" : "savings";
		this.current = {
			browsing: new Browsing(this.#play, first, () => this.#turn()),
			says: () => this.#greeting(),
			asked: null,
		};
	}

	/** Goes back from a part to the bar. Answers whether there was one open. */
	stepBack(): boolean {
		return this.current?.browsing.stepOut() ?? false;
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
		if (this.current !== null && action.ask !== undefined && reason === null) {
			this.current.asked = action;
			return "asks";
		}
		this.#carryOut(action);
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
		this.current.says = () => this.#greeting();
	}

	/** What whoever attends says first. */
	#greeting(): string {
		let { engine, t } = this.#play;
		if (engine.bank !== "town") return t(`economy.below.${engine.bank}.greeting`);
		return t("economy.keepers.bank.greeting");
	}

	/** Does a deal and keeps the playthrough, or has the keeper say why it cannot be done. */
	#carryOut({ run, sound, thanks }: Action): void {
		let { current } = this;
		if (current === null) return;
		let { engine, playthrough, sounds, t } = this.#play;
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
				refusal === "no-coins" ? t("economy.keepers.bank.refused") : refusalText(t, refusal);
		}
		void this.#play.update().then(() => current.browsing.settle());
	}
}

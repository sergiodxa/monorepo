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

import { keepOffer, startOffers } from "../focus";
import { OFFER_INTENT } from "../menu-events";

import type { Action, Ask, Dealing, Desk, Step } from "./dealing";
import type { Drafts } from "./workshop-desk";

import { bankDesks } from "./bank-desk";
import { refusalText } from "./dealing";
import { endVisit, visitOf } from "./place";
import { newDrafts, workshopDesks } from "./workshop-desk";

/** Whoever attends a part of the bank or the workshop. */
export type EconomyKeeper = "bank" | ArtisanId;

/** What is going on at the counter now. */
interface Current {
	place: VisitId;
	section: string;
	drafts: Drafts;
	/** The list a choice of the commission is made from, or null for the commission itself. */
	step: Step | null;
	/** Written each time it is shown, so it follows a change of language. */
	says: () => string;
	/** The deal waiting for an answer. */
	asked: string | null;
}

/** Puts the pointer on an offer, or on the first one when it is gone. */
function pointTo(id: string): void {
	let offers = [...document.querySelectorAll<HTMLElement>("dialog[open] [data-offer]")];
	let offer = offers.find((one) => one.getAttribute("value") === `${OFFER_INTENT}${id}`);
	if (offer === undefined) startOffers();
	else offer.focus();
	offer?.scrollIntoView({ block: "nearest" });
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
		let { engine, t } = this.#play;
		let visitor = {
			t,
			seed: engine.seed,
			patron: engine.progress,
			bank: engine.bank,
			priceRate: engine.priceRate,
		};
		return place === "bank" ? bankDesks(visitor) : workshopDesks(visitor, drafts, step);
	}

	/** Who attends the part that is open. */
	get keeper(): EconomyKeeper {
		let section = this.current?.section;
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
		let action = this.#find(this.current?.asked ?? null)?.action;
		return action?.kind === "do" ? action.ask : undefined;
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
			section: first,
			drafts: newDrafts(patron),
			step: null,
			says: () => this.#greeting(),
			asked: null,
		};
	}

	/** Goes back one step: from a list to the commission, and from there out to the game. */
	leave(id: string): void {
		let { current } = this;
		if (current !== null && current.step !== null) {
			let { step } = current;
			current.step = null;
			this.#play.screens.show(id);
			void this.#play.update().then(() => pointTo(`open:${step}`));
			return;
		}
		endVisit(this.#play.engine);
		this.current = null;
		void this.#play.update();
	}

	/** Does what an offer says at once, or answers that it asks first. */
	press(id: string): "asks" | "done" {
		let offer = this.#find(id);
		if (this.current === null || offer === undefined) return "done";
		let { action, reason } = offer;
		if (action.kind === "do" && action.ask !== undefined && reason === null) {
			this.current.asked = id;
			return "asks";
		}
		if (action.kind === "do") this.#carryOut(action);
		else this.#prepare(action, reason);
		return "done";
	}

	/** Goes ahead with the deal that was waiting for an answer. */
	confirm(): void {
		let action = this.#find(this.current?.asked ?? null)?.action;
		if (action?.kind === "do") this.#carryOut(action);
	}

	/** Opens another part, with the pointer on its first offer unless the arrows are moving through them. */
	async openSection(section: string): Promise<void> {
		if (this.current === null) return;
		this.current.section = section;
		this.current.step = null;
		this.current.says = () => this.#greeting();
		let { input, sounds } = this.#play;
		sounds.play("cursor", 0.3);
		await this.#play.update();
		let isOnParts = document.activeElement?.closest("[data-tabs]") !== null;
		if (!isOnParts || input.device === "touch") startOffers();
	}

	/** What whoever attends says first. */
	#greeting(): string {
		let { engine, t } = this.#play;
		if (engine.bank !== "town") return t(`economy.below.${engine.bank}.greeting`);
		return t(`economy.keepers.${this.keeper}.greeting`);
	}

	/** The offer with an id in the part that is open. */
	#find(id: string | null): Dealing | undefined {
		let open = this.desks.find((desk) => desk.id === this.current?.section);
		return open?.offers.find((offer) => offer.id === id);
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
			void this.#play.update().then(startOffers);
			return;
		}
		let artisan = ARTISANS.find((one) => one === current.section);
		if (artisan !== undefined) current.drafts[artisan] = action.draft;
		let { step } = current;
		if (!action.stays) current.step = null;
		void this.#play.update().then(() => (action.stays ? keepOffer() : pointTo(`open:${step}`)));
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
			sounds.play(sound, 0.6);
			current.says = () => thanks;
			playthrough.save();
		} else {
			sounds.play("refuse", 0.5);
			current.says = () =>
				refusal === "no-coins" ? t(`economy.keepers.${keeper}.refused`) : refusalText(t, refusal);
		}
		void this.#play.update().then(keepOffer);
	}
}

/**
 * The trade under way at a counter: the part of the keeper's work that is open, the color being tried
 * on the armor, what the keeper just said, and the purchase waiting for an answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Dye } from "~/app/services/game/look";
import type { TradeId } from "~/app/services/game/types";
import type { HeroPictures } from "~/resources/art/artwork";

import { isDone } from "~/app/services/game/jobs";

import type { Play } from "./play";
import type { Counter, Deal } from "./trade-offers";

import { keepOffer, startOffers } from "./focus";
import { bookWord } from "./magic-texts";
import { guildWord } from "./story-words";
import { countersOf, greetingOf, refusalOf } from "./trade-offers";

/** What is on the counter now. */
interface Trade {
	building: TradeId;
	section: string;
	color: Dye | null;
	pictures: HeroPictures | null;
	/** Written each time it is shown, so it follows a change of language. */
	says: () => string;
	/** The purchase waiting for an answer. */
	asked: string | null;
}

/** The counter of one page, with a trade on it while the character is at one. */
export class Bargain {
	trade: Trade | null = null;
	#play: Play;

	/** Trades for the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** The crystals of the trip, at the counters below ground that buy them; undefined at any other. */
	get pouch(): number | undefined {
		let { bank, carried } = this.#play.engine;
		let buyer = ({ city: "guild", town: null, zone: "shop" } as const)[bank];
		return this.trade !== null && this.trade.building === buyer ? carried : undefined;
	}

	/** What the keeper offers now, by the parts of their work. */
	get counters(): Counter[] {
		if (this.trade === null) return [];
		let { building, color } = this.trade;
		let { engine, playthrough, t } = this.#play;
		let { pouch } = this;
		let { progress, priceRate, seed } = engine;
		let { look } = playthrough;
		return countersOf(building, { t, seed, progress, look, color, pouch, priceRate });
	}

	/** What is asked before the purchase waiting for an answer. */
	get question(): Deal["ask"] {
		return this.#dealOf(this.trade?.asked ?? null)?.ask;
	}

	/** Goes to the counter the character is at, where the keeper greets. */
	open(): void {
		let { engine, playthrough } = this.#play;
		let { priceRate, progress, trading: building } = engine;
		if (building === null) return;
		let isReady = building === "guild" && isDone(progress.jobs.taken);
		let first: string = building === "smith" ? "repair" : building;
		let section = isReady ? "jobs" : first;
		this.trade = {
			building,
			section,
			color: playthrough.look.paint,
			pictures: playthrough.pictures,
			says: () => this.#greet(building, section, priceRate),
			asked: null,
		};
	}

	/** What a keeper says first; the one of the Guild asks for whoever did not come back before anything else. */
	#greet(building: TradeId, section: string, priceRate: number): string {
		let { engine, t } = this.#play;
		let asks = building === "guild" ? guildWord(t, engine) : null;
		if (building === "shop" && priceRate === 1) asks = bookWord(t, engine);
		return asks ?? greetingOf(t, building, section, priceRate);
	}

	/** Leaves the counter, and lets the game go on. */
	leave(): void {
		this.#play.engine.closeTrade();
		this.trade = null;
		void this.#play.update();
	}

	/** Does an offer at once, or answers that it costs too much not to ask first. */
	press(id: string): "asks" | "done" {
		let deal = this.#dealOf(id);
		if (this.trade === null || deal === undefined) return "done";
		if (deal.ask !== undefined && deal.reason === null) {
			this.trade.asked = id;
			return "asks";
		}
		void this.#carryOut(deal);
		return "done";
	}

	/** Goes ahead with the purchase that was waiting for an answer. */
	confirm(): void {
		let deal = this.#dealOf(this.trade?.asked ?? null);
		if (deal !== undefined) void this.#carryOut(deal);
	}

	/**
	 * Opens another part of the counter, where the keeper greets again since the last answer was about
	 * the part before, with the pointer on its first offer unless the arrows are moving through the parts.
	 */
	async openSection(section: string): Promise<void> {
		if (this.trade === null) return;
		let { building } = this.trade;
		let { engine, input, sounds } = this.#play;
		this.trade.section = section;
		this.trade.says = () => this.#greet(building, section, engine.priceRate);
		sounds.play("cursor", 0.3);
		await this.#play.update();
		let isOnParts = document.activeElement?.closest("[data-tabs]") !== null;
		if (!isOnParts || input.device === "touch") startOffers();
	}

	/** Shows the armor in a color before paying for it. */
	async tryColor(color: Dye): Promise<void> {
		if (this.trade === null) return;
		this.trade.color = color;
		void this.#play.update();
		let { dresser, playthrough } = this.#play;
		let look = { ...playthrough.look, paint: color };
		let wardrobe = await dresser.dress(() => playthrough.dress(look));
		if (wardrobe === null || this.trade === null) return;
		this.trade.pictures = playthrough.picturesOf(wardrobe);
		void this.#play.update();
	}

	/** The offer with an id, whichever part of the counter it is in. */
	#dealOf(id: string | null): Deal | undefined {
		return this.counters.flatMap(({ offers }) => offers).find((offer) => offer.id === id);
	}

	/** Does an offer and keeps the playthrough, or has the keeper say why it cannot be done. */
	async #carryOut(deal: Deal): Promise<void> {
		if (this.trade === null) return;
		let { dresser, engine, playthrough, sounds } = this.#play;
		let { building } = this.trade;
		let worn = engine.progress.gear.body?.material;
		let done = deal.run(engine.progress);
		if (isFailure(done)) {
			let { reason } = done.error;
			sounds.play("refuse", 0.5);
			this.trade.says = () => refusalOf(this.#play.t, building, reason);
			void this.#play.update();
			return;
		}
		if (deal.emptiesPouch === true) engine.emptyPouch();
		sounds.play(deal.sound, 0.6);
		this.trade.says = () => deal.thanks;
		let isDressed = done.data === playthrough.look && worn === engine.progress.gear.body?.material;
		playthrough.look = done.data;
		playthrough.save();
		void this.#play.update().then(keepOffer);
		if (isDressed) return;
		let wardrobe = await dresser.dress(() => playthrough.dress(playthrough.look));
		if (wardrobe === null) return;
		playthrough.wardrobe = wardrobe;
		if (this.trade !== null) this.trade.pictures = playthrough.pictures;
		void this.#play.update();
	}
}

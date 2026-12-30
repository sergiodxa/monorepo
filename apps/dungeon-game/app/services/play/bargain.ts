/**
 * The trade under way at a counter: where the pointer is among the parts of the keeper's work, the color being tried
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
import type { Counter, Customer, Deal } from "./trade-offers";

import { Browsing } from "./economy/browsing";
import { markedOf } from "./economy/selling";
import { bookWord } from "./magic-texts";
import { guildWord } from "./story-words";
import { countersOf, greetingOf, refusalOf, sellTogether } from "./trade-offers";

/** What is on the counter now. */
interface Trade {
	building: TradeId;
	/** Where the pointer is, and what is marked to be sold. */
	browsing: Browsing;
	color: Dye | null;
	pictures: HeroPictures | null;
	/** Written each time it is shown, so it follows a change of language. */
	says: () => string;
	/** The deal waiting for an answer. */
	asked: Deal | null;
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
		let customer = this.#customer;
		return this.trade === null || customer === null
			? []
			: countersOf(this.trade.building, customer);
	}

	/** Who the offers are worked out for, or null away from any counter. */
	get #customer(): Customer | null {
		if (this.trade === null) return null;
		let { color } = this.trade;
		let { engine, playthrough, t } = this.#play;
		let { pouch } = this;
		let { progress, priceRate, seed } = engine;
		let { look } = playthrough;
		return { t, seed, progress, look, color, pouch, priceRate };
	}

	/** What is asked before the purchase waiting for an answer. */
	get question(): Deal["ask"] {
		return this.trade?.asked?.ask;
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
			browsing: new Browsing(this.#play, section, () => this.#greetAgain()),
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

	/** Does an offer at once, marks one that is sold with others, or answers that it asks first. */
	press(id: string): "asks" | "done" {
		let { counter } = this;
		let deal = counter?.offers.find((offer) => offer.id === id);
		if (this.trade === null || deal === undefined) return "done";
		if (counter?.isSale === true && deal.reason === null) {
			this.trade.browsing.toggle(id);
			return "done";
		}
		return this.#consider(deal);
	}

	/** Asks before selling everything that is marked, all at once. */
	sellMarked(): "asks" | "done" {
		let customer = this.#customer;
		if (this.trade === null || customer === null) return "done";
		let marked = markedOf(this.counter?.offers ?? [], this.trade.browsing.marks);
		let sale = sellTogether(customer, marked);
		if (sale !== undefined) return this.#consider(sale);
		this.#play.sounds.play("refuse", 0.5);
		return "done";
	}

	/** Leaves a deal waiting for an answer, or does it at once when it asks nothing. */
	#consider(deal: Deal): "asks" | "done" {
		if (this.trade !== null && deal.ask !== undefined && deal.reason === null) {
			this.trade.asked = deal;
			return "asks";
		}
		void this.#carryOut(deal);
		return "done";
	}

	/** Goes ahead with the purchase that was waiting for an answer. */
	confirm(): void {
		let deal = this.trade?.asked ?? null;
		if (deal !== null) void this.#carryOut(deal);
	}

	/** The part of the counter in sight. */
	get counter(): Counter | undefined {
		return this.counters.find(({ id }) => id === this.trade?.browsing.section);
	}

	/** Greets again when another part comes in sight, since the last answer was about the one before. */
	#greetAgain(): void {
		if (this.trade === null) return;
		let { building, browsing } = this.trade;
		let { section } = browsing;
		this.trade.says = () => this.#greet(building, section, this.#play.engine.priceRate);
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

	/** Does an offer and keeps the playthrough, or has the keeper say why it cannot be done. */
	async #carryOut(deal: Deal): Promise<void> {
		if (this.trade === null) return;
		let { dresser, engine, playthrough, sounds } = this.#play;
		let { browsing, building } = this.trade;
		this.trade.asked = null;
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
		if (this.counter?.isSale === true) browsing.marks.clear();
		sounds.play(deal.sound, 0.6);
		this.trade.says = () => deal.thanks;
		let isDressed = done.data === playthrough.look && worn === engine.progress.gear.body?.material;
		playthrough.look = done.data;
		playthrough.save();
		void this.#play.update().then(() => browsing.settle());
		if (isDressed) return;
		let wardrobe = await dresser.dress(() => playthrough.dress(playthrough.look));
		if (wardrobe === null) return;
		playthrough.wardrobe = wardrobe;
		if (this.trade !== null) this.trade.pictures = playthrough.pictures;
		void this.#play.update();
	}
}

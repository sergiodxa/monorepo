/**
 * What each keeper offers for a playthrough as it is now, in the player's language. Every price and
 * every reason comes from the trades themselves, so the menu shows what pressing it will do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Result } from "@sdxc/result";

import { iife } from "@sdxc/iife";
import { failure, isFailure, success } from "@sdxc/result";

import type { Dye, Look } from "~/app/services/game/look";
import type { TradeReason } from "~/app/services/game/trade";
import type {
	BeltItem,
	Durable,
	FoeSpecies,
	GearKind,
	GearMaterials,
	Hand,
	Job,
	JobGoal,
	JobLog,
	Progress,
	TradeId,
	Item as Thing,
} from "~/app/services/game/types";
import type { Item } from "~/resources/art/icons";
import type { Drawing } from "~/resources/art/item";

import { BAGS, CRYSTAL_PRICE, STAMINA_POTION } from "~/app/services/game/balance";
import { BELT_ITEMS, countOf, POTION_KINDS } from "~/app/services/game/belt";
import { payGuildDebt } from "~/app/services/game/economy/bank";
import {
	containmentJobs,
	outbreakOfJob,
	takeContainment,
} from "~/app/services/game/economy/outbreaks";
import { fundsOf, keep } from "~/app/services/game/economy/state";
import { GEAR_KINDS, MATERIALS } from "~/app/services/game/gear";
import { wearsDown } from "~/app/services/game/items";
import { giveUp, goalCount, handIn, isDone, jobsToday, takeJob } from "~/app/services/game/jobs";
import {
	buyBag,
	buyOffer,
	nextBag,
	sellItem,
	stockToday,
	trades,
} from "~/app/services/game/market";
import { isPriceless, pricesOf } from "~/app/services/game/prices";
import { standingOf } from "~/app/services/game/reputation";
import { fangOf, reforge, reforgePrice } from "~/app/services/game/sets/reforge";
import {
	buyItem,
	crystalsWorth,
	itemPrice,
	mendingPrice,
	paint,
	paintPrice,
	repair,
	repairItem,
	repairPrice,
	beltPlaces,
	beltRoom,
	potionWorth,
	pouchWorth,
	sellCrystals,
	sellPotion,
	sellPouch,
	takeUsed,
	TradeError,
} from "~/app/services/game/trade";
import { SLOTS, WEAPON_KINDS } from "~/app/services/game/types";
import { LOOT_ICONS, wearIcon } from "~/resources/art/loot-icons";

import type { ItemSheet, PriceWords } from "./item-words";

import { knownOf, whereText } from "./bestiary-words";
import { askTogether, totalOf } from "./economy/selling";
import { briefSheetOf, HAND_ORDER, noteOf, priceWords, sheetOf } from "./item-words";
import { iconFor, itemName } from "./items";

/** One thing the keeper sells, mends or buys. */
export interface Offer {
	/** What the page gets back when it is pressed. */
	id: string;
	/** Its drawing. Without one its place stays empty. */
	icon?: Item | "stairs";
	/** Its drawing when it is one of the many pieces without an icon of their own name. */
	drawing?: Drawing;
	/** The kind of foe it is about, whose drawing goes in the place of an icon. */
	foe?: FoeSpecies;
	/** The dye an armor is shown in. */
	dye?: Dye | null;
	name: string;
	/** What it costs. Null when there is nothing to charge for, as for a piece already in use. */
	price: number | null;
	/** Whether the price is paid to the character. */
	earns?: boolean;
	/** What it does or what changes with it. */
	note: string;
	/** Why it cannot be done now, or null when it can. */
	reason: string | null;
	/** The coins it promises for later, which the price would pay now. */
	pays?: number;
	/** How much of it is done, such as `3/5`. */
	progress?: string;
	/** What stands in the place of the price when it has none. */
	mark?: string;
	/** The state of the piece it is about, from 0 to 1. */
	condition?: number;
	/** Both prices of the piece it is about, and why they are low. */
	prices?: PriceWords | null;
	/** The thing it is about, which a slot shows in the frame of its rank, with how many and how worn. */
	item?: Thing;
	/** What the thing is like, for the detail of a slot. Without it the detail is the note. */
	sheet?: ItemSheet;
	/** What the detail adds to the sheet. */
	about?: string;
}

/** One of the parts a keeper's work is split in. */
export interface Section {
	id: string;
	name: string;
	offers: ReadonlyArray<Offer>;
	/** What the list says while it has nothing. */
	empty?: string;
	/** Whether its offers are things to look at, which go in slots with the detail below, or lines to read. */
	isGrid?: boolean;
	/** Whether pressing its offers marks them, to be sold together. */
	isSale?: boolean;
	/** Whether it is one thing to do, which the bar does by itself while it has a single offer. */
	isDirect?: boolean;
}

/** The offer a part does right from the bar, or undefined for one to go inside of. */
export function directOf<T extends Offer>({
	isDirect = false,
	offers,
}: Pick<Section, "isDirect"> & { offers: ReadonlyArray<T> }): T | undefined {
	return isDirect && offers.length === 1 ? offers[0] : undefined;
}

/** An offer the page can carry out. */
export interface Deal extends Offer {
	/** Does it, answering the look the character has from then on. Nothing changes on a failure. */
	run: (progress: Progress) => Result<Look, TradeError>;
	/** What the keeper says once it is done. */
	thanks: string;
	/** What is asked before doing it, for what costs a lot, with its own two answers when they differ. */
	ask?: { title: string; note: string; confirm?: string; cancel?: string };
	/** Whether it takes the crystals of the pouch, which are the trip's and not of the progress. */
	emptiesPouch?: boolean;
	/** What it sounds like. */
	sound: "coins" | "repair" | "buy";
}

/** A part of a keeper's work, with offers that can be carried out. */
export interface Counter extends Section {
	offers: ReadonlyArray<Deal>;
}

/** What the offers are worked out from. */
export interface Customer {
	t: I18n["t"];
	/** The seed of the playthrough, which decides the board of jobs. */
	seed: number;
	progress: Progress;
	/** What anything sold or mended costs here for each coin it costs in the town; the same without it. */
	priceRate?: number;
	/** The crystals of the trip, for whoever buys them below ground. */
	pouch?: number;
	look: Look;
	/** The color being tried on the armor. */
	color: Dye | null;
}

/** The name of the text about a piece nobody wears yet. */
const MISSING = { sword: "swordNone", armor: "armorNone", shield: "shieldNone" } as const;

/** The name of the text for a used piece. */
const USED = { sword: "usedSword", armor: "usedArmor", shield: "usedShield" } as const;

/** Finishes an offer: a rehearsal over a copy of the progress says why it cannot be done, if so. */
function deal(
	{ look, progress, t }: Customer,
	offer: Omit<Deal, "reason" | "run">,
	trade: (progress: Progress) => Result<number | Look, TradeError>,
): Deal {
	let run = (from: Progress): Result<Look, TradeError> => {
		let done = trade(from);
		if (isFailure(done)) return done;
		return success(typeof done.data === "number" ? look : done.data);
	};
	let rehearsal = run(structuredClone(progress));
	let reason = isFailure(rehearsal) ? reasonText(t, rehearsal.error.reason) : null;
	return { ...offer, reason, run };
}

/** Why a trade cannot be done, in words. */
export function reasonText(t: I18n["t"], reason: TradeReason): string {
	return t(`trade.reasons.${reason}`);
}

/** The coins the Guild keeps from a sale of crystals for what is owed, as the sale itself does it. */
function keptBySale(progress: Progress, pouch?: number): number {
	let after = structuredClone(progress);
	sellCrystals(after, pouch);
	return Math.max(0, crystalsWorth(progress, pouch) - (after.coins - progress.coins));
}

/** What is owed to the Guild for rescues, paid whole or as far as the coins go. */
function debtOffers(customer: Customer): Deal[] {
	let { progress, t } = customer;
	let { guildDebt, savings } = progress.economy;
	if (guildDebt === 0) return [];
	let price = Math.min(guildDebt, fundsOf(progress) || guildDebt);
	return [
		deal(
			customer,
			{
				id: "pay-guild",
				icon: "coin",
				name: t("economy.guild.payDebt"),
				price,
				note: `${t("economy.guild.debt", { coins: guildDebt })} ${t("economy.guild.debtNote")}`,
				thanks: t("economy.keepers.bank.paid"),
				ask: {
					title: t("economy.bank.askPay"),
					note: t("economy.bank.askPayNote", { price, coins: progress.coins, savings }),
					confirm: t("economy.bank.pay"),
				},
				sound: "coins",
			},
			(from) => {
				let paid = payGuildDebt(from, price);
				if (isFailure(paid)) return failure(new TradeError("no-coins"));
				keep(from, paid.data.account);
				return success(price);
			},
		),
	];
}

/** The part that pays the Guild back, there only while something is owed. */
function debtCounters(customer: Customer): Counter[] {
	let offers = debtOffers(customer);
	if (offers.length === 0) return [];
	return [{ id: "debt", name: customer.t("economy.guild.payDebt"), offers, isDirect: true }];
}

/** What the Guild pays for the crystals. */
function guildOffers(customer: Customer): Deal[] {
	let { pouch, progress, t } = customer;
	let kept = keptBySale(progress, pouch);
	let keeps = kept > 0 ? ` ${t("economy.guild.kept", { coins: kept })}` : "";
	return [
		deal(
			customer,
			{
				id: "sell",
				icon: "crystal",
				name: t("trade.offers.sell"),
				price: crystalsWorth(progress, pouch) - kept,
				earns: true,
				note: `${t("trade.offers.sellNote")}${keeps}`,
				thanks: t("trade.keepers.guild.sold"),
				emptiesPouch: pouch !== undefined,
				sound: "coins",
			},
			(from) => sellCrystals(from, pouch),
		),
	];
}

/** What a job asks for, in a few words. */
export function jobName(t: I18n["t"], goal: JobGoal): string {
	switch (goal.kind) {
		case "hunt":
			return t("jobs.hunt", {
				count: goal.count,
				name: t(`economy.species.${goal.species}.${goal.count === 1 ? "one" : "many"}`),
			});
		case "crystals":
			return t("jobs.crystals", { count: goal.count });
		case "depth":
			return t("jobs.depth", { floor: goal.floor });
	}
}

/** How much of the job taken is done, or that it all is. */
export function jobProgress(t: I18n["t"], taken: NonNullable<JobLog["taken"]>): string {
	return isDone(taken) ? t("jobs.done") : `${taken.done}/${goalCount(taken.goal)}`;
}

/** The last day of a job. */
function dueText(t: I18n["t"], { day }: Progress, { due }: Pick<Job, "due">): string {
	return due <= day ? t("jobs.dueToday") : t("jobs.due", { day: due });
}

/** What a job is about: where to find the kind of foe it asks for, once one was met, and its last day. */
export function jobText(
	t: I18n["t"],
	seed: number,
	progress: Progress,
	job: Pick<Job, "due" | "goal">,
): string {
	let { goal } = job;
	let last = dueText(t, progress, job);
	if (goal.kind !== "hunt" || knownOf(progress, goal.species) !== "met") return last;
	return `${whereText(t, seed, progress, goal.species)} ${last}`;
}

/** What shows beside a job: the foe it asks for, or the drawing of its kind. */
function jobPicture(goal: JobGoal): Pick<Offer, "foe" | "icon"> {
	return goal.kind === "hunt" ? { foe: goal.species } : { icon: JOB_ICONS[goal.kind] };
}

/** The drawing of each kind of job that asks for no foe. */
export const JOB_ICONS = {
	crystals: "crystal",
	depth: "stairs",
} as const satisfies Record<Exclude<JobGoal["kind"], "hunt">, Offer["icon"]>;

/** The job taken, which is handed in by pressing it, and the way to give it up. */
function takenOffers(customer: Customer, taken: NonNullable<JobLog["taken"]>): Deal[] {
	let { progress, seed, t } = customer;
	let { done, goal, pay } = taken;
	let state = iife(() => {
		if (isDone(taken)) return t("trade.jobs.handIn");
		if (goal.kind !== "depth") return t("jobs.count", { done, count: goalCount(goal) });
		return done > 0 ? t("jobs.floor", { floor: done }) : "";
	});
	return [
		deal(
			customer,
			{
				id: "hand-in",
				...jobPicture(goal),
				name: jobName(t, goal),
				price: pay,
				earns: true,
				progress: jobProgress(t, taken),
				note: `${state} ${jobText(t, seed, progress, taken)}`.trim(),
				thanks: t("trade.keepers.guild.paid"),
				sound: "coins",
			},
			handIn,
		),
		deal(
			customer,
			{
				id: "give-up",
				name: t("trade.jobs.giveUp"),
				price: null,
				note: t("trade.jobs.giveUpNote"),
				thanks: t("trade.keepers.guild.gaveUp"),
				ask: {
					title: t("trade.jobs.askGiveUp"),
					note: t("trade.jobs.askGiveUpNote"),
					confirm: t("trade.jobs.drop"),
					cancel: t("trade.jobs.keep"),
				},
				sound: "buy",
			},
			giveUp,
		),
	];
}

/** A job of the board, taken after a question that tells its pay and its last day. */
function boardOffer(
	customer: Customer,
	job: Job,
	{ about = "", name = jobName(customer.t, job.goal) }: { about?: string; name?: string } = {},
): Deal {
	let { progress, seed, t } = customer;
	let note =
		about === "" ? jobText(t, seed, progress, job) : `${about} ${dueText(t, progress, job)}`;
	return deal(
		customer,
		{
			id: `job:${job.id}`,
			...jobPicture(job.goal),
			name,
			price: null,
			pays: job.pay,
			note,
			thanks: t("trade.keepers.guild.taken"),
			ask: {
				title: t("trade.jobs.ask"),
				note: t("trade.jobs.askNote", { name, pay: job.pay, due: note }),
				confirm: t("trade.jobs.take"),
			},
			sound: "buy",
		},
		(from) => {
			let taken = takeJob(from, job);
			if (!isFailure(taken)) from.economy = takeContainment(from.economy, job);
			return taken;
		},
	);
}

/** The jobs against the outbreaks and the king the Guild knows of. */
function urgentOffers(customer: Customer): Deal[] {
	let { progress, t } = customer;
	return containmentJobs(progress).map((job) => {
		let against = outbreakOfJob(progress.economy, job);
		let isKing = against?.kind === "king";
		return boardOffer(customer, job, {
			about: t(isKing ? "economy.guild.kingNote" : "economy.guild.containNote"),
			name: t(isKing ? "economy.guild.king" : "economy.guild.contain", {
				floor: against?.floor ?? 1,
				name: jobName(t, job.goal),
			}),
		});
	});
}

/** The job taken, if there is one, and what the Guild's board still has today, the urgent first. */
function jobOffers(customer: Customer): Deal[] {
	let { progress, seed } = customer;
	let { taken } = progress.jobs;
	let board = [
		...urgentOffers(customer),
		...jobsToday(seed, progress).map((job) => boardOffer(customer, job)),
	];
	return taken === null ? board : [...takenOffers(customer, taken), ...board];
}

/** What the note of the stamina potion says of it: how long it lasts. */
const TIRELESS = { seconds: STAMINA_POTION.lasts } as const;

/** What the shop offers. */
function shopOffers(customer: Customer): Deal[] {
	let { priceRate, progress, t } = customer;
	let carried = (item: BeltItem) => ({
		count: countOf(progress.belt, item),
		free: beltRoom(progress, item),
		places: beltPlaces(progress, item),
	});
	return BELT_ITEMS.map((item) =>
		deal(
			customer,
			{
				id: item,
				icon: item,
				name: t(`trade.offers.${item}`),
				price: itemPrice(item, progress, priceRate),
				note: `${t(`trade.offers.${item}Note`, TIRELESS)} ${t("trade.carried", carried(item))}`,
				thanks: t(`trade.keepers.shop.${item}`),
				sound: "buy",
			},
			(from) => buyItem(from, item, priceRate),
		),
	);
}

/** Mending a piece, worn or in the bag. */
function repairOffer(customer: Customer, item: Durable): Deal {
	let { look, progress, priceRate, t } = customer;
	let isWorn = Object.values(progress.gear).includes(item);
	let place = t(isWorn ? "trade.offers.worn" : "trade.offers.inBag");
	return deal(
		customer,
		{
			id: `repair:${item.id}`,
			item,
			drawing: iconFor(item, isWorn ? look.paint : null),
			name: itemName(t, item),
			price: mendingPrice(progress, item, priceRate) || null,
			condition: item.condition,
			note: item.condition < 1 ? `${place} ${t("trade.offers.repairNote")}` : place,
			thanks: t("trade.keepers.smith.repaired"),
			sound: "repair",
		},
		(from) => repairItem(from, item.id, priceRate),
	);
}

/** The name of a used piece, with the hand it is for when it goes in one. */
function usedName(t: I18n["t"], kind: GearKind, hand?: Hand): string {
	if (kind === "armor" || hand === undefined) return t(`trade.offers.${USED[kind]}`);
	return t(`trade.offers.${kind === "sword" ? "usedSwordIn" : "usedShieldIn"}.${hand}`);
}

/** A used piece for free, while the character has nothing where it goes, once for each hand it could go in. */
function usedOffers(customer: Customer): Deal[] {
	let { look, t } = customer;
	let places = GEAR_KINDS.flatMap((kind): Array<{ kind: GearKind; hand?: Hand }> => {
		return kind === "armor" ? [{ kind }] : HAND_ORDER.map((hand) => ({ kind, hand }));
	});
	return places
		.map(({ hand, kind }) =>
			deal(
				customer,
				{
					id: hand === undefined ? `used:${kind}` : `used:${kind}:${hand}`,
					icon: iconOf(kind, MATERIALS[kind][0]),
					dye: look.paint,
					name: usedName(t, kind, hand),
					price: 0,
					note: `${t(`trade.compare.${MISSING[kind]}`)} ${t("trade.offers.usedNote")}`,
					thanks: t("trade.keepers.smith.used"),
					sound: "buy",
				},
				(from) => takeUsed(from, kind, hand),
			),
		)
		.filter(({ reason }) => reason === null);
}

/** Everything the character has that can be mended: what is worn, and what the bag has damaged. */
function repairOffers(customer: Customer): Deal[] {
	let { progress, priceRate, t } = customer;
	let worn = SLOTS.flatMap((slot) => progress.gear[slot] ?? []).filter(wearsDown);
	let carried = progress.bag.items.filter(wearsDown).filter(({ condition }) => condition < 1);
	let all = deal(
		customer,
		{
			id: "repair:all",
			icon: "hammer",
			name: t("trade.offers.all"),
			price: repairPrice(progress, "all", priceRate) || null,
			note: t("trade.offers.allNote"),
			thanks: t("trade.keepers.smith.repaired"),
			sound: "repair",
		},
		(from) => repair(from, "all", priceRate),
	);
	let pieces = [...worn, ...carried].map((item) => repairOffer(customer, item));
	return [...usedOffers(customer), all, ...pieces];
}

/** The icon of a piece in a material. */
export function iconOf<K extends GearKind>(kind: K, material: GearMaterials[K]): Item {
	return `${kind}-${material}` as Item;
}

/** Both prices in one text, for a question. */
export function priceNote(prices: PriceWords | null): string {
	return prices === null ? "" : `${prices.both} ${prices.wear}`.trim();
}

/** What a building has on show today. The piece bought goes in the bag. */
function stockOffers(customer: Customer, building: TradeId): Deal[] {
	let { priceRate, progress, seed, t } = customer;
	return stockToday(seed, progress, building, priceRate).map(({ isFound, item, price }) => {
		let name = itemName(t, item);
		let sheet = sheetOf(t, progress.gear, item);
		let note = noteOf(t, sheet);
		let found = isFound ? t("trade.offers.found") : undefined;
		let prices = priceWords(t, progress, item, { rate: priceRate, pays: "sell" });
		return deal(
			customer,
			{
				id: `buy:${item.id}`,
				item,
				sheet: briefSheetOf(t, sheet, item),
				about: found,
				drawing: iconFor(item),
				name,
				price,
				condition: wearsDown(item) && item.condition < 1 ? item.condition : undefined,
				prices,
				note: found === undefined ? note : `${note} ${found}`,
				thanks: t(`trade.keepers.${building === "smith" ? "smith" : "shop"}.bought`),
				ask: {
					title: t("trade.askNew"),
					note: `${t("trade.askBuyNote", { name, price })} ${priceNote(prices)}`,
				},
				sound: "buy",
			},
			(from) => buyOffer(seed, from, building, item.id, priceRate),
		);
	});
}

/** The crystals of the trip, for whoever trades below ground. */
function pouchOffers(customer: Customer): Deal[] {
	let { pouch = 0, t } = customer;
	if (pouch === 0) return [];
	let price = pouchWorth(pouch);
	return [
		deal(
			customer,
			{
				id: "sell-pouch",
				icon: "crystal",
				name: t("items.stack", { name: t("trade.crystals"), count: pouch }),
				price,
				earns: true,
				note: t("trade.offers.pouchNote", { coins: pouch * CRYSTAL_PRICE }),
				thanks: t("trade.below.sold"),
				ask: {
					title: t("trade.askSell"),
					note: t("trade.offers.askPouch", { price, coins: pouch * CRYSTAL_PRICE }),
					confirm: t("trade.sell"),
				},
				emptiesPouch: true,
				sound: "coins",
			},
			(from) => sellPouch(from, pouch),
		),
	];
}

/** The potions of the belt, which the shop buys back one by one, so a full belt can make room for another. Each one is an offer of its own. */
function potionSales({ progress, t, ...customer }: Customer): Deal[] {
	let potions = POTION_KINDS.flatMap((kind) =>
		Array.from({ length: countOf(progress.belt, kind) }, (_, place) => ({ kind, place })),
	);
	return potions.map(({ kind, place }) => {
		let name = t(`trade.offers.${kind}`);
		let price = potionWorth(kind, progress);
		return deal(
			{ ...customer, progress, t },
			{
				id: `sell-potion:${kind}:${place}`,
				icon: kind,
				name,
				price,
				earns: true,
				note: t("trade.offers.freesPlace", { count: countOf(progress.belt, kind) }),
				thanks: t("trade.keepers.shop.sold"),
				ask: {
					title: t("trade.askSell"),
					note: t("trade.askSellNote", { name, price }),
					confirm: t("trade.sell"),
				},
				sound: "coins",
			},
			(from) => sellPotion(from, kind),
		);
	});
}

/** What a building buys from the bag. A piece is asked about first, since it does not come back. */
function saleOffers(customer: Customer, building: TradeId): Deal[] {
	let { priceRate, progress, t } = customer;
	let wanted = progress.bag.items.filter((item) => trades(building, item));
	return wanted.map((item) => {
		let name = itemName(t, item);
		let price = isPriceless(item) ? null : pricesOf(progress, item).sell;
		let isPart = item.type === "part";
		let sheet = sheetOf(t, progress.gear, item);
		let prices = priceWords(t, progress, item, { rate: priceRate, pays: "sell" });
		return deal(
			customer,
			{
				id: `sell:${item.id}`,
				item,
				sheet: briefSheetOf(t, sheet, item),
				drawing: iconFor(item),
				name,
				price,
				earns: true,
				condition: wearsDown(item) ? item.condition : undefined,
				prices,
				note: isPart ? "" : noteOf(t, sheet),
				thanks: t(`trade.keepers.${building === "smith" ? "smith" : "shop"}.sold`),
				ask: isPart
					? undefined
					: {
							title: t("trade.askSell"),
							note: `${t("trade.askSellNote", { name, price: price ?? 0 })} ${priceNote(prices)}`.trim(),
							confirm: t("trade.sell"),
						},
				sound: "coins",
			},
			(from) => sellItem(from, building, item.id),
		);
	});
}

/**
 * Some sales as a single deal: either all of them go through or nothing changes. One alone keeps its own
 * question, which tells more of it; there is always a question, since nothing sold comes back.
 */
export function sellTogether(customer: Customer, sales: ReadonlyArray<Deal>): Deal | undefined {
	let { t } = customer;
	let [first] = sales;
	if (first === undefined) return undefined;
	return deal(
		customer,
		{
			id: "together",
			name: "",
			price: totalOf(sales),
			earns: true,
			note: "",
			thanks: first.thanks,
			ask: sales.length === 1 && first.ask !== undefined ? first.ask : askTogether(t, sales),
			emptiesPouch: sales.some(({ emptiesPouch }) => emptiesPouch === true),
			sound: "coins",
		},
		(from) => {
			let copy = structuredClone(from);
			let failed = sales.map(({ run }) => run(copy)).find(isFailure);
			if (failed !== undefined) return failed;
			for (let { run } of sales) run(from);
			return success(totalOf(sales));
		},
	);
}

/** The parts of a building that buys and sells, after its own work. */
function marketCounters(customer: Customer, building: TradeId): Counter[] {
	let { t } = customer;
	return [
		{
			id: "stock",
			name: t("trade.tabs.buy"),
			isGrid: true,
			offers: stockOffers(customer, building),
			empty: t("trade.offers.soldOut"),
		},
		{
			id: "sale",
			name: t("trade.tabs.sale"),
			isGrid: true,
			isSale: true,
			offers: [
				...(building === "shop" ? pouchOffers(customer) : []),
				...saleOffers(customer, building),
				...(building === "shop" ? potionSales(customer) : []),
			],
			empty: t(`trade.offers.${building === "smith" ? "noneSmith" : "noneShop"}`),
		},
	];
}

/** The next magic bag, while there is a larger one. */
function bagOffers(customer: Customer): Deal[] {
	let { progress, t } = customer;
	let size = nextBag(progress);
	if (size === null) return [];
	let { crystals, price, slots } = BAGS[size];
	let name = t(`trade.bags.${size}`);
	return [
		deal(
			customer,
			{
				id: `bag:${size}`,
				drawing: LOOT_ICONS[`bag-${size}`],
				name,
				price,
				note: t("trade.bags.note", { slots, crystals, now: BAGS[progress.bag.size].slots }),
				thanks: t("trade.keepers.guild.bag"),
				ask: { title: t("trade.askNew"), note: t("trade.bags.askNote", { name, price }) },
				sound: "buy",
			},
			(from) => buyBag(from, size),
		),
	];
}

/** The kinds the weapon of Tiamat can be forged into again, for the price of each time. */
function reforgeOffers(customer: Customer): Deal[] {
	let { progress, t } = customer;
	let fang = fangOf(progress);
	if (fang === null) return [];
	let price = reforgePrice(progress);
	return WEAPON_KINDS.filter((kind) => kind !== fang.weapon).map((weapon) => {
		let kind = t(`items.kinds.${weapon}`);
		return deal(
			customer,
			{
				id: `reforge:${weapon}`,
				drawing: iconFor({ ...fang, weapon }),
				name: `${kind.charAt(0).toUpperCase()}${kind.slice(1)}`,
				price,
				note: t("trade.offers.reforgeNote"),
				thanks: t("trade.keepers.smith.reforged"),
				ask: {
					title: t("trade.offers.askReforge"),
					note: t("trade.offers.askReforgeNote", { name: kind, price }),
					confirm: t("trade.offers.reforge"),
				},
				sound: "buy",
			},
			(from) => {
				let forged = reforge(from, weapon);
				return isFailure(forged) ? forged : success(price);
			},
		);
	});
}

/** The part that forges the weapon of Tiamat again, there only in the town and for whoever has it. */
function reforgeCounters(customer: Customer): Counter[] {
	let offers = (customer.priceRate ?? 1) > 1 ? [] : reforgeOffers(customer);
	return offers.length === 0
		? []
		: [{ id: "reforge", name: customer.t("trade.tabs.reforge"), offers }];
}

/** What the smith offers, one part for each kind of work. */
function smithCounters(customer: Customer): Counter[] {
	let { color, look, priceRate, progress, t } = customer;
	let { body } = progress.gear;
	let painting = deal(
		customer,
		{
			id: "paint",
			drawing: body === null ? wearIcon("body", "leather", color) : iconFor(body, color),
			name: t("trade.offers.paint"),
			price: paintPrice(progress, priceRate),
			note: t("trade.offers.paintNote"),
			thanks: t("trade.keepers.smith.painted"),
			sound: "buy",
		},
		(from) => paint(from, look, color, priceRate),
	);
	return [
		{
			id: "repair",
			name: t("trade.tabs.repair"),
			offers: repairOffers(customer),
			isGrid: true,
		},
		...marketCounters(customer, "smith"),
		{ id: "paint", name: t("trade.tabs.paint"), offers: [painting] },
		...reforgeCounters(customer),
	];
}

/** Everything a keeper offers. A keeper with one kind of work has a single part. */
export function countersOf(building: TradeId, customer: Customer): Counter[] {
	switch (building) {
		case "guild":
			return [
				{
					id: "guild",
					name: customer.t("trade.tabs.sell"),
					offers: guildOffers(customer),
					isDirect: true,
				},
				...debtCounters(customer),
				{
					id: "jobs",
					name: customer.t("trade.tabs.jobs"),
					offers: jobOffers(customer),
					empty: customer.t("trade.jobs.none"),
				},
				{
					id: "bag",
					name: customer.t("trade.tabs.bag"),
					offers: bagOffers(customer),
					isDirect: true,
					empty: customer.t("trade.bags.largest"),
				},
			];
		case "shop":
			return [
				{
					id: "shop",
					name: customer.t("trade.tabs.belt"),
					offers: shopOffers(customer),
					isGrid: true,
				},
				...marketCounters(customer, "shop"),
			];
		case "smith":
			return smithCounters(customer);
	}
}

/** What a keeper answers to a trade that cannot be done: their own words about money, or the reason. */
export function refusalOf(t: I18n["t"], building: TradeId, reason: TradeReason): string {
	if (building === "guild" && reason === "nothing") return t("trade.keepers.guild.nothing");
	return reason === "no-coins" && building !== "guild"
		? t(`trade.keepers.${building}.refused`)
		: reasonText(t, reason);
}

/** The name of a keeper; below ground, where other people trade, the one of their stall. */
export function keeperName(t: I18n["t"], building: TradeId, priceRate = 1): string {
	if (priceRate > 1) return t(`trade.below.names.${building}`);
	return t(`trade.keepers.${building}.name`);
}

/** What a keeper says first about a part of their work; below ground, that everything costs more there. */
export function greetingOf(
	t: I18n["t"],
	building: TradeId,
	section: string,
	priceRate = 1,
): string {
	if (priceRate > 1 && section !== "jobs") {
		return t(`trade.below.${section === "sale" ? "sale" : building}`);
	}
	return t(section === "jobs" ? "trade.keepers.guild.jobs" : `trade.keepers.${building}.greeting`);
}

/**
 * What the town thinks of the character, as each keeper lets it show: the Guild says it, and the others
 * only when it changes what they charge. Null when there is nothing to say.
 */
export function standingText(t: I18n["t"], building: TradeId, progress: Progress): string | null {
	let standing = standingOf(progress.reputation);
	if (building === "guild") return `${t("standing.label")}: ${t(`standing.${standing}`)}`;
	return standing === "neutral" ? null : t(`standing.prices.${standing}`);
}

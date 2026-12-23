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
import { isFailure, success } from "@sdxc/result";

import type { Dye, Look } from "~/app/services/game/look";
import type { TradeError, TradeReason } from "~/app/services/game/trade";
import type {
	BeltItem,
	GearKind,
	GearMaterials,
	Job,
	JobGoal,
	JobLog,
	Progress,
	TradeId,
} from "~/app/services/game/types";
import type { Item } from "~/resources/art/icons";

import { BELT } from "~/app/services/game/balance";
import { GEAR_KINDS, isHeavy, MATERIALS } from "~/app/services/game/gear";
import { giveUp, goalCount, handIn, isDone, jobsToday, takeJob } from "~/app/services/game/jobs";
import { standingOf } from "~/app/services/game/reputation";
import {
	buyGear,
	buyItem,
	crystalsWorth,
	gearPrice,
	itemPrice,
	paint,
	paintPrice,
	repair,
	repairPrice,
	sellCrystals,
	takeUsed,
} from "~/app/services/game/trade";

/** One thing the keeper sells, mends or buys. */
export interface Offer {
	/** What the page gets back when it is pressed. */
	id: string;
	/** Its drawing. Without one its place stays empty. */
	icon?: Item | "stairs";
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
}

/** One of the parts a keeper's work is split in. */
export interface Section {
	id: string;
	name: string;
	offers: ReadonlyArray<Offer>;
	/** What the list says while it has nothing. */
	empty?: string;
}

/** An offer the page can carry out. */
export interface Deal extends Offer {
	/** Does it, answering the look the character has from then on. Nothing changes on a failure. */
	run: (progress: Progress) => Result<Look, TradeError>;
	/** What the keeper says once it is done. */
	thanks: string;
	/** What is asked before doing it, for what costs a lot, with its own two answers when they differ. */
	ask?: { title: string; note: string; confirm?: string; cancel?: string };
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
	look: Look;
	/** The color being tried on the armor. */
	color: Dye | null;
}

/** The names of the two texts that compare a piece with the one worn. */
const COMPARISONS = {
	sword: ["swordLess", "swordMore"],
	armor: ["armorLess", "armorMore"],
	shield: ["shieldLess", "shieldMore"],
} as const;

/** The name of the text about a piece nobody wears yet. */
const MISSING = { sword: "swordNone", armor: "armorNone", shield: "shieldNone" } as const;

/** The name of the text for a used piece. */
const USED = { sword: "usedSword", armor: "usedArmor", shield: "usedShield" } as const;

/** The name of a piece of gear. */
export function gearName<K extends GearKind>(
	t: I18n["t"],
	kind: K,
	material: GearMaterials[K],
): string {
	return t(`gear.${kind}.${material}` as "gear.sword.iron");
}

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

/** What the Guild offers. */
function guildOffers(customer: Customer): Deal[] {
	let { progress, t } = customer;
	return [
		deal(
			customer,
			{
				id: "sell",
				icon: "crystal",
				name: t("trade.offers.sell"),
				price: crystalsWorth(progress),
				earns: true,
				note: t("trade.offers.sellNote"),
				thanks: t("trade.keepers.guild.sold"),
				sound: "coins",
			},
			sellCrystals,
		),
	];
}

/** What a job asks for, in a few words. */
export function jobName(t: I18n["t"], goal: JobGoal): string {
	switch (goal.kind) {
		case "hunt":
			return t(`jobs.hunt.${goal.species}`, { count: goal.count });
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
function dueText({ progress, t }: Customer, { due }: Job): string {
	return due <= progress.day ? t("jobs.dueToday") : t("jobs.due", { day: due });
}

/** The drawing of each kind of job. */
const JOB_ICONS = {
	hunt: "sword-iron",
	crystals: "crystal",
	depth: "stairs",
} as const satisfies Record<JobGoal["kind"], Offer["icon"]>;

/** The job taken, which is handed in by pressing it, and the way to give it up. */
function takenOffers(customer: Customer, taken: NonNullable<JobLog["taken"]>): Deal[] {
	let { t } = customer;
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
				icon: JOB_ICONS[goal.kind],
				name: jobName(t, goal),
				price: pay,
				earns: true,
				progress: jobProgress(t, taken),
				note: `${state} ${dueText(customer, taken)}`.trim(),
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

/** The job taken, if there is one, and what the Guild's board still has today. */
function jobOffers(customer: Customer): Deal[] {
	let { progress, seed, t } = customer;
	let { taken } = progress.jobs;
	let board = jobsToday(seed, progress).map((job) => {
		let name = jobName(t, job.goal);
		let due = dueText(customer, job);
		return deal(
			customer,
			{
				id: `job:${job.id}`,
				icon: JOB_ICONS[job.goal.kind],
				name,
				price: null,
				pays: job.pay,
				note: due,
				thanks: t("trade.keepers.guild.taken"),
				ask: {
					title: t("trade.jobs.ask"),
					note: t("trade.jobs.askNote", { name, pay: job.pay, due }),
					confirm: t("trade.jobs.take"),
				},
				sound: "buy",
			},
			(from) => takeJob(from, job),
		);
	});
	return taken === null ? board : [...takenOffers(customer, taken), ...board];
}

/** What the shop offers. */
function shopOffers(customer: Customer): Deal[] {
	let { progress, t } = customer;
	let counts = {
		potion: { count: progress.belt.potions, most: BELT.potions },
		stone: { count: progress.belt.stones, most: BELT.stones },
	};
	return (["potion", "stone"] satisfies BeltItem[]).map((item) =>
		deal(
			customer,
			{
				id: item,
				icon: item,
				name: t(`trade.offers.${item}`),
				price: itemPrice(item, progress),
				note: `${t(`trade.offers.${item}Note`)} ${t("trade.carried", counts[item])}`,
				thanks: t(`trade.keepers.shop.${item}`),
				sound: "buy",
			},
			(from) => buyItem(from, item),
		),
	);
}

/** Mending a piece, or a used one for free in the place of a piece that is gone. */
function repairOffer(customer: Customer, kind: GearKind): Deal {
	let { look, progress, t } = customer;
	let piece = progress.gear[kind];
	let id = `repair:${kind}`;
	if (piece === null) {
		return deal(
			customer,
			{
				id,
				icon: iconOf(kind, MATERIALS[kind][0]),
				dye: look.paint,
				name: t(`trade.offers.${USED[kind]}`),
				price: 0,
				note: `${t(`trade.compare.${MISSING[kind]}`)} ${t("trade.offers.usedNote")}`,
				thanks: t("trade.keepers.smith.used"),
				sound: "buy",
			},
			(from) => takeUsed(from, kind),
		);
	}
	return deal(
		customer,
		{
			id,
			icon: iconOf(kind, piece.material),
			dye: look.paint,
			name: gearName(t, kind, piece.material),
			price: repairPrice(progress, kind) || null,
			condition: piece.condition,
			note: piece.condition < 1 ? t("trade.offers.repairNote") : "",
			thanks: t("trade.keepers.smith.repaired"),
			sound: "repair",
		},
		(from) => repair(from, kind),
	);
}

/** The icon of a piece in a material. */
export function iconOf<K extends GearKind>(kind: K, material: GearMaterials[K]): Item {
	return `${kind}-${material}` as Item;
}

/** What changes with a piece, compared with the one worn, in words. */
function compare({ progress, t }: Customer, kind: GearKind, index: number): string {
	let materials: ReadonlyArray<string> = MATERIALS[kind];
	let worn = progress.gear[kind];
	let texts: string[] = [];
	if (worn === null) texts.push(t(`trade.compare.${MISSING[kind]}`));
	else if (worn.material !== materials[index]) {
		let isMore = index > materials.indexOf(worn.material);
		texts.push(t(`trade.compare.${COMPARISONS[kind][isMore ? 1 : 0]}`));
	}
	if (kind === "armor") {
		let weight = isHeavy(MATERIALS.armor[index]!) ? ("heavy" as const) : ("light" as const);
		texts.push(t(`trade.compare.${weight}`));
	}
	return texts.join(" ");
}

/** The three materials of a kind of gear, with the one worn among them. */
function gearOffers<K extends GearKind>(customer: Customer, kind: K): Deal[] {
	let { look, progress, t } = customer;
	let worn = progress.gear[kind];
	return (MATERIALS[kind] as ReadonlyArray<GearMaterials[K]>).map((material, index) => {
		let isWorn = worn?.material === material;
		let name = gearName(t, kind, material);
		let price = gearPrice(progress, kind, material);
		let question = worn === null ? ("askNew" as const) : ("ask" as const);
		return deal(
			customer,
			{
				id: `${kind}:${material}`,
				icon: iconOf(kind, material),
				dye: look.paint,
				name,
				price: isWorn ? null : price,
				mark: t("trade.inUse"),
				condition: isWorn ? worn?.condition : undefined,
				note: compare(customer, kind, index),
				thanks: t("trade.keepers.smith.bought"),
				ask: { title: t(`trade.${question}`), note: t(`trade.${question}Note`, { name, price }) },
				sound: "buy",
			},
			(from) => buyGear(from, kind, material),
		);
	});
}

/** What the smith offers, one part for each kind of work. */
function smithCounters(customer: Customer): Counter[] {
	let { color, look, progress, t } = customer;
	let all = deal(
		customer,
		{
			id: "repair:all",
			icon: "hammer",
			name: t("trade.offers.all"),
			price: repairPrice(progress, "all") || null,
			note: t("trade.offers.allNote"),
			thanks: t("trade.keepers.smith.repaired"),
			sound: "repair",
		},
		(from) => repair(from, "all"),
	);
	let painting = deal(
		customer,
		{
			id: "paint",
			icon: iconOf("armor", progress.gear.armor?.material ?? "leather"),
			dye: color,
			name: t("trade.offers.paint"),
			price: paintPrice(progress),
			note: t("trade.offers.paintNote"),
			thanks: t("trade.keepers.smith.painted"),
			sound: "buy",
		},
		(from) => paint(from, look, color),
	);
	return [
		{
			id: "repair",
			name: t("trade.tabs.repair"),
			offers: [...GEAR_KINDS.map((kind) => repairOffer(customer, kind)), all],
		},
		...GEAR_KINDS.map((kind) => ({
			id: kind,
			name: t(`trade.tabs.${kind}`),
			offers: gearOffers(customer, kind),
		})),
		{ id: "paint", name: t("trade.tabs.paint"), offers: [painting] },
	];
}

/** Everything a keeper offers. A keeper with one kind of work has a single part. */
export function countersOf(building: TradeId, customer: Customer): Counter[] {
	switch (building) {
		case "guild":
			return [
				{ id: "guild", name: customer.t("trade.tabs.sell"), offers: guildOffers(customer) },
				{
					id: "jobs",
					name: customer.t("trade.tabs.jobs"),
					offers: jobOffers(customer),
					empty: customer.t("trade.jobs.none"),
				},
			];
		case "shop":
			return [{ id: "shop", name: "", offers: shopOffers(customer) }];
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

/** What a keeper says first about a part of their work. */
export function greetingOf(t: I18n["t"], building: TradeId, section: string): string {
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

/**
 * What each keeper offers for a playthrough as it is now, in the player's language. Every price and
 * every reason comes from the trades themselves, so the menu shows what pressing it will do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { Dye, Look } from "~/app/services/game/look";
import type { TradeError, TradeReason } from "~/app/services/game/trade";
import type {
	BeltItem,
	GearKind,
	GearMaterials,
	Progress,
	TradeId,
} from "~/app/services/game/types";
import type { Item } from "~/resources/art/icons";

import { BELT } from "~/app/services/game/balance";
import { GEAR_KINDS, isHeavy, MATERIALS } from "~/app/services/game/gear";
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
	icon: Item;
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
}

/** An offer the page can carry out. */
export interface Deal extends Offer {
	/** Does it, answering the look the character has from then on. Nothing changes on a failure. */
	run: (progress: Progress) => Result<Look, TradeError>;
	/** What the keeper says once it is done. */
	thanks: string;
	/** What is asked before doing it, for a purchase that costs a lot. */
	ask?: { title: string; note: string };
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
				price: itemPrice(item),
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
export function iconOf<K extends GearKind>(kind: K, material: GearMaterials[K]): Offer["icon"] {
	return `${kind}-${material}` as Offer["icon"];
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
			price: paintPrice(),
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
			return [{ id: "guild", name: "", offers: guildOffers(customer) }];
		case "shop":
			return [{ id: "shop", name: "", offers: shopOffers(customer) }];
		case "smith":
			return smithCounters(customer);
	}
}

/** What a keeper answers to a trade that cannot be done: their own words about money, or the reason. */
export function refusalOf(t: I18n["t"], building: TradeId, reason: TradeReason): string {
	if (building === "guild") return t("trade.keepers.guild.nothing");
	return reason === "no-coins" ? t(`trade.keepers.${building}.refused`) : reasonText(t, reason);
}

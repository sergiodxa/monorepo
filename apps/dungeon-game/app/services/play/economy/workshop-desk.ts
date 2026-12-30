/**
 * The workshop of the artisans: a commission prepared a choice at a time, with its price, its parts and
 * its days in sight from the first one, and the piece picked up once it is made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Parts } from "~/app/services/game/economy/artisans";
import type { ArtisanId, CommissionRequest } from "~/app/services/game/economy/state";
import type { Shape } from "~/app/services/game/loot";
import type { EffectId, PartKind, Progress } from "~/app/services/game/types";

import {
	collectOrder,
	commission,
	commissionPrice,
	daysOfWork,
	masteryOf,
	partsNeeded,
} from "~/app/services/game/economy/artisans";
import { COMMISSION, SKILL } from "~/app/services/game/economy/balance";
import { ARTISANS, keep } from "~/app/services/game/economy/state";
import { ItemError, putItem, takeItem } from "~/app/services/game/inventory";
import { effectsFor, materialsFor } from "~/app/services/game/loot";
import { objectsInUse } from "~/app/services/game/magic/objects";
import { fangOf, reforge, reforgePrice } from "~/app/services/game/sets/reforge";
import { PARTS, WEAPON_KINDS } from "~/app/services/game/types";

import { drawingFor, iconFor, itemName, kindOf, pieceName } from "../items";

import type { Dealing, Desk, Refusal, Step, Visitor } from "./dealing";

import { dealing, refusalText } from "./dealing";

/** The pieces each artisan makes, the first of them the one a commission starts from. */
const PIECES: Readonly<Record<ArtisanId, ReadonlyArray<Shape>>> = {
	smith: [
		{ type: "weapon", weapon: "long-sword" },
		...WEAPON_KINDS.filter((kind) => kind !== "long-sword").map((weapon): Shape => ({
			type: "weapon",
			weapon,
		})),
		...objectsInUse().map((focus): Shape => ({ type: "focus", focus })),
	],
	armorer: [
		{ type: "armor", slot: "body" },
		{ type: "armor", slot: "head" },
		{ type: "armor", slot: "feet" },
		{ type: "shield" },
	],
	jeweler: [
		{ type: "accessory", shape: "ring" },
		{ type: "accessory", shape: "amulet" },
	],
};

/** The shares of the deepest floor a piece can be ordered for, which leaves a short list at any depth. */
const FLOORS = [1, 0.75, 0.5, 0.25, 0] as const;

/** The commissions being prepared, one for each artisan. */
export type Drafts = Record<ArtisanId, CommissionRequest>;

/** A commission for another piece, which keeps every choice the new one can have too. */
function changePiece(draft: CommissionRequest, piece: Shape): CommissionRequest {
	let materials = materialsFor(piece);
	let effects = effectsFor(piece);
	let isKept = draft.material !== null && materials.includes(draft.material);
	return {
		...draft,
		piece,
		material: isKept ? draft.material : (materials[0] ?? null),
		chosen: draft.chosen.filter((effect) => effects.includes(effect)),
	};
}

/** A commission with another number of properties, which lets go of the chosen ones that no longer fit. */
function changeProperties(draft: CommissionRequest, properties: number): CommissionRequest {
	return { ...draft, properties, chosen: draft.chosen.slice(0, properties) };
}

/** The commissions a visit starts from: the plainest piece of each artisan, for the deepest floor reached. */
export function newDrafts({ deepest }: Pick<Progress, "deepest">): Drafts {
	let draftOf = (artisan: ArtisanId): CommissionRequest => {
		let piece = PIECES[artisan][0]!;
		let properties = piece.type === "accessory" ? 1 : 0;
		let material = materialsFor(piece)[0] ?? null;
		return { piece, material, level: Math.max(1, deepest), properties, chosen: [] };
	};
	return { smith: draftOf("smith"), armorer: draftOf("armorer"), jeweler: draftOf("jeweler") };
}

/** The parts the character has at hand, in the bag and in the chest. */
export function partsHeld({ bag, chest }: Progress): Parts {
	let held: Parts = {};
	for (let item of [...bag.items, ...chest.items]) {
		if (item.type === "part") held[item.part] = (held[item.part] ?? 0) + item.count;
	}
	return held;
}

/** Takes parts from the bag, and from the chest what the bag does not have. */
function takeParts(from: Progress, parts: Parts): void {
	for (let part of PARTS) {
		let count = parts[part] ?? 0;
		let taken = takeItem(from, "bag", `part-${part}`, count);
		if (taken?.type === "part") count -= taken.count;
		takeItem(from, "chest", `part-${part}`, count);
	}
}

/** Why an artisan would not make a piece even for all the coins and parts in the world, or null. */
function objectionTo({ patron }: Visitor, request: CommissionRequest): Refusal | null {
	let plenty = Object.fromEntries(PARTS.map((part) => [part, Infinity])) as Parts;
	let outcome = commission({ ...patron, coins: Number.MAX_SAFE_INTEGER }, request, plenty);
	return isFailure(outcome) ? outcome.error.reason : null;
}

/** What a commission takes, each part with how many of it the character has. */
function partsText({ patron, t }: Visitor, request: CommissionRequest): string {
	let held = partsHeld(patron);
	let list = Object.entries(partsNeeded(request)).map(([part, count]) =>
		t("economy.commissions.part", {
			name: t(`items.parts.${part as PartKind}`),
			held: held[part as PartKind] ?? 0,
			count,
		}),
	);
	return t("economy.commissions.parts", { list: list.join(", ") });
}

/** The names of some properties. */
function effectsText({ t }: Visitor, effects: ReadonlyArray<EffectId>): string {
	if (effects.length === 0) return t("economy.commissions.none");
	return effects.map((effect) => t(`items.effects.${effect}`)).join(", ");
}

/** A line that opens one of the lists. */
function stepOffer({ t }: Visitor, step: Step, offer: { name: string; note: string }): Dealing {
	return {
		id: `open:${step}`,
		...offer,
		price: null,
		mark: t("economy.commissions.change"),
		reason: null,
		action: { kind: "open", step },
	};
}

/** Orders the piece as it is prepared, with everything it takes. */
function orderOffer(visitor: Visitor, artisan: ArtisanId, draft: CommissionRequest): Dealing {
	let { patron, t } = visitor;
	let price = commissionPrice(patron, draft);
	let name = pieceName(t, draft.piece, draft.material);
	let parts = partsText(visitor, draft);
	let days = t("economy.commissions.days", { day: patron.day + daysOfWork(draft) });
	return dealing(
		visitor,
		{
			id: "order",
			drawing: drawingFor(draft.piece, draft.material),
			name: t("economy.commissions.order"),
			price,
			note: `${parts} ${days}`,
		},
		{
			run: (from) => {
				let ordered = commission(from, draft, partsHeld(from));
				if (isFailure(ordered)) return ordered.error.reason;
				takeParts(from, ordered.data.parts);
				keep(from, ordered.data.account);
				return null;
			},
			thanks: t(`economy.keepers.${artisan}.ordered`),
			sound: "buy",
			ask: {
				title: t("economy.commissions.ask"),
				note: t("economy.commissions.askNote", { name, price, parts, days }),
				confirm: t("economy.commissions.order"),
				cancel: t("trade.cancel"),
			},
		},
	);
}

/** The lines of a commission being prepared, one for each choice, and the one that orders it. */
function draftOffers(visitor: Visitor, artisan: ArtisanId, draft: CommissionRequest): Dealing[] {
	let { t } = visitor;
	let { chosen, level, material, piece, properties } = draft;
	let lines: Dealing[] = [
		stepOffer(visitor, "type", {
			name: t("economy.commissions.type", { value: t(`items.kinds.${kindOf(piece)}`) }),
			note: t("economy.commissions.typeNote"),
		}),
	];
	if (material !== null) {
		lines.push(
			stepOffer(visitor, "material", {
				name: t("economy.commissions.material", { value: t(`items.stuffs.${material}`) }),
				note: t("economy.commissions.materialNote"),
			}),
		);
	}
	lines.push(
		stepOffer(visitor, "floor", {
			name: t("economy.commissions.floor", { floor: level }),
			note: t("economy.commissions.floorNote"),
		}),
		stepOffer(visitor, "properties", {
			name: t("economy.commissions.properties", { count: properties }),
			note: t("economy.commissions.propertiesNote"),
		}),
	);
	if (properties > 0) {
		lines.push(
			stepOffer(visitor, "chosen", {
				name: t("economy.commissions.choose", { value: effectsText(visitor, chosen) }),
				note: t("economy.commissions.chooseNote", {
					count: Math.min(COMMISSION.chosen, properties),
				}),
			}),
		);
	}
	return [...lines, orderOffer(visitor, artisan, draft)];
}

/** One choice of a list, with what the whole commission would cost with it. */
function pickOffer(
	visitor: Visitor,
	draft: CommissionRequest,
	offer: Pick<Dealing, "id" | "name" | "note"> & Partial<Dealing>,
): Dealing {
	let refusal = objectionTo(visitor, draft);
	return {
		price: commissionPrice(visitor.patron, draft),
		reason: refusal === null ? null : refusalText(visitor.t, refusal),
		...offer,
		action: { kind: "pick", draft, stays: false },
	};
}

/** The properties to choose from; pressing one again lets go of it. */
function chosenOffers(visitor: Visitor, draft: CommissionRequest): Dealing[] {
	let { t } = visitor;
	let most = Math.min(COMMISSION.chosen, draft.properties);
	return effectsFor(draft.piece).map((effect) => {
		let isPicked = draft.chosen.includes(effect);
		let isFull = !isPicked && draft.chosen.length >= most;
		let chosen = isPicked
			? draft.chosen.filter((one) => one !== effect)
			: [...draft.chosen, effect];
		return {
			id: `pick:${effect}`,
			name: t(`items.effects.${effect}`),
			price: null,
			mark: isPicked ? t("economy.commissions.picked") : "",
			note: t(`items.about.${effect}`),
			reason: isFull ? t("economy.commissions.chooseNote", { count: most }) : null,
			action: { kind: "pick", draft: { ...draft, chosen }, stays: true },
		};
	});
}

/** The floors a piece can be ordered for, from the deepest reached to the first. */
function floorsFor(deepest: number): number[] {
	return [...new Set(FLOORS.map((share) => Math.max(1, Math.round(deepest * share))))];
}

/** A name with a capital letter, as a line of its own starts. */
function asTitle(name: string): string {
	return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
}

/** What one of the lists has. */
function listOffers(
	visitor: Visitor,
	artisan: ArtisanId,
	draft: CommissionRequest,
	step: Step,
): Dealing[] {
	let { patron, t } = visitor;
	switch (step) {
		case "type":
			return PIECES[artisan].map((piece) => {
				let next = changePiece(draft, piece);
				return pickOffer(visitor, next, {
					id: `pick:${kindOf(piece)}`,
					drawing: drawingFor(piece, next.material),
					name: asTitle(t(`items.kinds.${kindOf(piece)}`)),
					note: t("economy.commissions.typeNote"),
				});
			});
		case "material":
			return materialsFor(draft.piece).map((material) =>
				pickOffer(
					visitor,
					{ ...draft, material },
					{
						id: `pick:${material}`,
						drawing: drawingFor(draft.piece, material),
						name: t(`items.stuffs.${material}`),
						note: t("economy.commissions.materialNote"),
					},
				),
			);
		case "floor":
			return floorsFor(patron.deepest).map((level) =>
				pickOffer(
					visitor,
					{ ...draft, level },
					{
						id: `pick:${level}`,
						name: t("economy.commissions.floor", { floor: level }),
						note: t("economy.commissions.floorNote"),
					},
				),
			);
		case "properties": {
			let least = draft.piece.type === "accessory" ? 1 : 0;
			let counts = SKILL.map((_, count) => count).filter((count) => count >= least);
			return counts.map((count) =>
				pickOffer(visitor, changeProperties(draft, count), {
					id: `pick:${count}`,
					name: t("economy.commissions.properties", { count }),
					note: t(
						count > masteryOf(patron.economy, artisan)
							? "economy.commissions.learns"
							: "economy.commissions.propertiesNote",
					),
				}),
			);
		}
		case "chosen":
			return chosenOffers(visitor, draft);
		case "reforge":
			return reforgeOffers(visitor);
	}
}

/** The kinds of weapon the one of Tiamat can be forged into, for the price of each time. */
function reforgeOffers(visitor: Visitor): Dealing[] {
	let { patron, t } = visitor;
	let fang = fangOf(patron);
	if (fang === null) return [];
	let price = reforgePrice(patron);
	return WEAPON_KINDS.filter((kind) => kind !== fang.weapon).map((weapon) => {
		let name = t(`items.kinds.${weapon}`);
		return dealing(
			visitor,
			{
				id: `reforge:${weapon}`,
				drawing: iconFor({ ...fang, weapon }),
				name: asTitle(name),
				price,
				note: t("economy.commissions.reforgeNote"),
			},
			{
				run: (from) => {
					let forged = reforge(from, weapon);
					if (!isFailure(forged)) return null;
					return forged.error instanceof ItemError ? "full" : forged.error.reason;
				},
				thanks: t("economy.keepers.smith.reforged"),
				sound: "buy",
				ask: {
					title: t("economy.commissions.reforgeAsk"),
					note: t("economy.commissions.reforgeAskNote", { name, price }),
					confirm: t("economy.commissions.reforgeDo"),
					cancel: t("trade.cancel"),
				},
			},
		);
	});
}

/** The line that opens the kinds the weapon of Tiamat can take, for the smith and whoever has it. */
function reforgeLine(visitor: Visitor, artisan: ArtisanId): Dealing[] {
	let { patron, t } = visitor;
	let fang = artisan === "smith" ? fangOf(patron) : null;
	if (fang === null) return [];
	return [
		{
			...stepOffer(visitor, "reforge", {
				name: t("economy.commissions.reforge", { name: itemName(t, fang) }),
				note: t("economy.commissions.reforgeNote"),
			}),
			drawing: iconFor(fang),
		},
	];
}

/** The piece an artisan is making, or has ready to be picked up. */
function madeOffer(visitor: Visitor, artisan: ArtisanId): Dealing | null {
	let { patron, seed, t } = visitor;
	let { order } = patron.economy.artisans[artisan];
	if (order === null) return null;
	let { ready, request } = order;
	let isReady = ready <= patron.day;
	return dealing(
		visitor,
		{
			id: "collect",
			drawing: drawingFor(request.piece, request.material),
			name: pieceName(t, request.piece, request.material),
			price: null,
			mark: t(isReady ? "economy.commissions.collect" : "economy.commissions.waiting", {
				day: ready,
			}),
			note: isReady
				? t("economy.commissions.collectNote")
				: t("economy.commissions.days", { day: ready }),
		},
		{
			run: (from) => {
				let collected = collectOrder(from, seed, artisan);
				if (isFailure(collected)) return collected.error.reason;
				if (!putItem(from, "bag", collected.data.item)) return "full";
				keep(from, collected.data.account);
				return null;
			},
			thanks: t(`economy.keepers.${artisan}.ready`),
			sound: "buy",
		},
	);
}

/** What the artisans do, one part for each, with the list open in the part it belongs to. */
export function workshopDesks(visitor: Visitor, drafts: Drafts, step: Step | null): Desk[] {
	return ARTISANS.map((artisan) => {
		let draft = drafts[artisan];
		let made = madeOffer(visitor, artisan);
		let offers = () => {
			if (step === "reforge") return artisan === "smith" ? reforgeOffers(visitor) : [];
			let more = reforgeLine(visitor, artisan);
			if (made !== null) return [made, ...more];
			if (step === null) return [...draftOffers(visitor, artisan, draft), ...more];
			return listOffers(visitor, artisan, draft, step);
		};
		return {
			id: artisan,
			name: visitor.t(`economy.commissions.tabs.${artisan}`),
			offers: offers(),
		};
	});
}

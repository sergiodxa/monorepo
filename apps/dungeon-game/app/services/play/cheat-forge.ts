/**
 * The equipment the cheats make under way: whether it is made to measure or has a name, and every choice
 * about the piece in sight, which is always one that can be made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cheat } from "~/app/services/game/cheats/cheats";
import type { NamedRequest, PieceGroup } from "~/app/services/game/cheats/forge";
import type { CommissionRequest } from "~/app/services/game/economy/state";
import type { EffectId, Equipment, Material, Rarity, UniqueId } from "~/app/services/game/types";
import type { Drawing } from "~/resources/art/item";

import { RARITY } from "~/app/services/game/balance";
import {
	craftedFor,
	fitCraft,
	fitNamed,
	namedFor,
	namesByKind,
	piecesByGroup,
} from "~/app/services/game/cheats/forge";
import { kindOf, materialsFor } from "~/app/services/game/loot";
import { takenIn } from "~/app/services/game/named/having";
import { piecesOf, SET_PIECES, SETS } from "~/app/services/game/sets/kinds";

import type { Play } from "./play";

import { CHEAT_WINDOWS } from "./cheat-ids";
import { OFFER_INTENT, startOffers } from "./focus";
import { drawingFor, iconFor, itemName, pieceName } from "./items";

/** The ways to make a piece, in the order the menu shows them: to measure, one with a name, or one of a set. */
export const FORGE_PARTS = ["measure", "named", "sets"] as const;

/** One of the ways to make a piece. */
export type ForgePart = (typeof FORGE_PARTS)[number];

/** A piece of the list. */
export interface ForgeEntry {
	/** What the page gets back when it is pressed. */
	id: string;
	name: string;
	rarity: Rarity;
	icon: Drawing;
	/** Whether the playthrough has it already, so there is no second one of it. */
	isHad: boolean;
}

/** Some of the pieces, under what they have in common. */
export interface ForgeGroup {
	id: string;
	name: string;
	entries: ReadonlyArray<ForgeEntry>;
}

/** The pieces with a name of each kind, without the ones made for a set, which are listed with the rest of it. */
function aloneByKind(): ReturnType<typeof namesByKind> {
	return namesByKind()
		.map(({ kind, names }) => ({
			kind,
			names: names.filter((name) => !(SET_PIECES as ReadonlyArray<string>).includes(name)),
		}))
		.filter(({ names }) => names.length > 0);
}

/** The equipment the cheats make in one page. */
export class CheatForge {
	/** Whether its window is on the page. */
	isOpen = false;
	part: ForgePart = "measure";
	readonly #play: Play;
	#craft: CommissionRequest = {
		piece: { type: "weapon", weapon: "dagger" },
		material: null,
		level: 1,
		properties: 0,
		chosen: [],
	};
	#named: NamedRequest = { unique: "gram", level: 1, material: null };

	/** Makes equipment for the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** Opens it on the first kind of piece, for the deepest floor reached. */
	open(): void {
		let level = Math.max(1, this.#play.engine.progress.deepest);
		this.isOpen = true;
		this.part = "measure";
		this.#craft = fitCraft({ ...this.#craft, piece: piecesByGroup().weapons[0]!, level });
		this.#named = fitNamed({ unique: aloneByKind()[0]!.names[0]!, level, material: null });
	}

	/** Puts it away. */
	leave(): void {
		this.isOpen = false;
		void this.#play.update();
	}

	/** Turns to one of the ways to make a piece, with the pointer on the first of its list. */
	async turnTo(part: string): Promise<void> {
		let next = FORGE_PARTS.find((one) => one === part);
		if (next === undefined || next === this.part) return;
		this.part = next;
		let names = this.#names;
		if (names.length > 0 && !names.includes(this.#named.unique)) {
			this.#named = fitNamed({ ...this.#named, unique: names[0]! });
		}
		await this.#play.update();
		if (!(document.activeElement instanceof HTMLInputElement)) startOffers();
	}

	/** What is asked for now, as the cheat that makes it. */
	get cheat(): Extract<Cheat, { kind: "craft" | "named" }> {
		return this.part !== "measure"
			? { kind: "named", request: this.#named }
			: { kind: "craft", request: this.#craft };
	}

	/** The piece that would be made now. */
	get piece(): Equipment {
		let { cheat } = this;
		let { engine } = this.#play;
		return cheat.kind === "named"
			? namedFor(engine, cheat.request)
			: craftedFor(engine, cheat.request);
	}

	/** What the list has the pointer on. */
	get chosen(): string {
		let { cheat } = this;
		return cheat.kind === "named" ? cheat.request.unique : kindOf(cheat.request.piece);
	}

	/** The list of the part in sight, in the words of the player, with each piece as it would come out. */
	get groups(): ForgeGroup[] {
		if (this.part === "measure") return this.#measureGroups();
		return this.part === "sets" ? this.#setGroups() : this.#namedGroups();
	}

	/** The names of the part in sight, or none when it makes pieces to measure. */
	get #names(): UniqueId[] {
		if (this.part === "measure") return [];
		return this.part === "sets"
			? SETS.flatMap(piecesOf)
			: aloneByKind().flatMap(({ names }) => names);
	}

	/** Follows the pointer to a kind of piece or to a name. Any other button leaves the piece as it is. */
	follow(value: string): void {
		if (value.startsWith(OFFER_INTENT)) this.#pick(value.slice(OFFER_INTENT.length));
	}

	/** Takes a kind of piece or a name, and opens the window with every choice about it. */
	async take(id: string): Promise<void> {
		this.#pick(id);
		await this.#play.update();
		this.#play.screens.show(CHEAT_WINDOWS.piece);
	}

	/** Moves the floor the piece is made for by some floors. */
	moveLevel(by: number): void {
		this.pickLevel(this.cheat.request.level + by);
	}

	/** Picks the floor the piece is made for. */
	pickLevel(level: number): void {
		this.#change({ level });
	}

	/** Picks what the piece is made of. */
	pickMaterial(material: Material): void {
		this.#change({ material });
	}

	/** Picks the rarity of a piece to measure, with all the properties one of it can have. */
	pickRarity(rarity: Rarity): void {
		this.#craft = fitCraft({ ...this.#craft, properties: RARITY[rarity].properties.to });
		void this.#play.update();
	}

	/** Chooses a property of a piece to measure, or lets go of it. One too many takes the place of the last. */
	flipEffect(effect: EffectId): void {
		let { chosen, properties } = this.#craft;
		let others = chosen.filter((one) => one !== effect);
		let isChosen = others.length < chosen.length;
		this.#craft = {
			...this.#craft,
			chosen: isChosen ? others : [...others.slice(0, Math.max(0, properties - 1)), effect],
		};
		this.#craft = fitCraft(this.#craft);
		void this.#play.update();
	}

	/** Every kind of piece, by what it is for. */
	#measureGroups(): ForgeGroup[] {
		let { t } = this.#play;
		let { material } = this.#craft;
		return Object.entries(piecesByGroup()).map(([id, pieces]) => ({
			id,
			name: t(`cheats.forge.groups.${id as PieceGroup}`),
			entries: pieces.map((piece) => ({
				id: kindOf(piece),
				name: pieceName(t, piece, null),
				rarity: "common",
				icon: drawingFor(piece, materialsFor(piece).find((one) => one === material) ?? null),
				isHad: false,
			})),
		}));
	}

	/** Every piece with a name that was not made for a set, by its kind. */
	#namedGroups(): ForgeGroup[] {
		let { t } = this.#play;
		return aloneByKind().map(({ kind, names }) => ({
			id: kind,
			name: t(`items.kinds.${kind}`),
			entries: this.#entriesOf(names),
		}));
	}

	/** Every set whole, under the name of whoever it belongs to. */
	#setGroups(): ForgeGroup[] {
		let { t } = this.#play;
		return SETS.map((set) => ({
			id: set,
			name: t(`sets.names.${set}`),
			entries: this.#entriesOf(piecesOf(set)),
		}));
	}

	/** Some pieces with a name, with the ones the playthrough has marked. */
	#entriesOf(names: ReadonlyArray<UniqueId>): ForgeEntry[] {
		let { engine, t } = this.#play;
		let had = takenIn(engine)();
		let { level } = this.#named;
		return names.map((unique) => {
			let piece = namedFor(engine, { unique, level, material: null });
			return {
				id: unique,
				name: itemName(t, piece),
				rarity: piece.rarity,
				icon: iconFor(piece),
				isHad: had.has(unique),
			};
		});
	}

	/** Changes what both ways to make a piece have. */
	#change(change: Partial<Pick<NamedRequest, "level" | "material">>): void {
		if (this.part !== "measure") this.#named = fitNamed({ ...this.#named, ...change });
		else this.#craft = fitCraft({ ...this.#craft, ...change });
		void this.#play.update();
	}

	/** Picks a kind of piece or a name of the list in sight, keeping every choice it can have too. */
	#pick(id: string): void {
		if (this.part !== "measure") {
			let unique = this.#names.find((name) => name === id);
			if (unique === undefined || unique === this.#named.unique) return;
			this.#named = fitNamed({ ...this.#named, unique });
		} else {
			let piece = Object.values(piecesByGroup())
				.flat()
				.find((shape) => kindOf(shape) === id);
			if (piece === undefined || kindOf(piece) === kindOf(this.#craft.piece)) return;
			this.#craft = fitCraft({ ...this.#craft, piece });
		}
		void this.#play.update();
	}
}

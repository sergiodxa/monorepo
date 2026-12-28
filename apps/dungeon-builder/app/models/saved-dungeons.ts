/**
 * The dungeons kept in this browser. Each save is an entry of its own, so one that is broken or does not
 * fit leaves the others as they are, and an automatic save never writes over one made by hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";
import * as s from "remix/data-schema";

/** Every entry of the game starts with this; the number changes when an old entry stops being readable. */
const PREFIX = "dungeon-builder:1:";

/** Who made a save: the player, or the game by itself. */
export type SaveKind = "hand" | "auto";

const SAVED = s.object({
	savedAt: s.number(),
	/** Milliseconds of the page spent playing. */
	played: s.number(),
	ether: s.number(),
	tally: s.object({
		groups: s.number(),
		killed: s.number(),
		escaped: s.number(),
		stolen: s.number(),
		drained: s.number(),
		lost: s.number(),
	}),
	/** The floor the page looked at, from zero; saves from when there was only one say nothing. */
	floor: s.defaulted(s.number(), 0),
	/** What the page looked at there: an art pixel, and the pixels of the page each art pixel covered. */
	view: s.object({ x: s.number(), y: s.number(), zoom: s.number() }),
	/** What the assistant has already said. */
	told: s.array(s.string()),
	/** The game itself, which only the simulation can read. */
	game: s.any(),
});

/** A save as it is written. */
export type SavedDungeon = s.InferOutput<typeof SAVED>;

/** What the list says of a save. */
export type Summary = Omit<SavedDungeon, "floor" | "game" | "told" | "view">;

/** A line of the list. */
export interface Listing {
	/** The dungeon, which its two saves share. */
	id: string;
	kind: SaveKind;
	name: string;
	/** Null when the save cannot be read. */
	summary: Summary | null;
}

/** Why a save could not be written. */
export class SaveError extends Error {
	override name = "SaveError";

	/** `full` when deleting other saves would help, and `blocked` when the browser keeps nothing. */
	constructor(
		readonly reason: "full" | "blocked",
		options?: ErrorOptions,
	) {
		super(`The browser's storage is ${reason}`, options);
	}
}

/** A save that is missing, cut short, or from something else. */
export class UnreadableError extends Error {
	override name = "UnreadableError";
}

/** The saves of this browser. */
export class SavedDungeons {
	/** Asks for the storage each time, since reaching for a blocked one throws. */
	constructor(readonly open: () => Storage = () => window.localStorage) {}

	/** Every save, the newest first and the ones that cannot be read last. */
	list(): Listing[] {
		let keys = wrap(() => {
			let storage = this.open();
			return Array.from({ length: storage.length }, (_, index) => storage.key(index) ?? "");
		});
		if (isFailure(keys)) return [];
		return keys.data
			.flatMap((key): Listing[] => {
				let found = /^(?<id>[^:]+):(?<kind>hand|auto)$/u.exec(
					key.startsWith(PREFIX) ? key.slice(PREFIX.length) : "",
				);
				if (found === null) return [];
				let id = found.groups!.id!;
				let kind = found.groups!.kind as SaveKind;
				let read = this.read(id, kind);
				if (isFailure(read)) return [{ id, kind, name: this.nameOf(id), summary: null }];
				let { ether, played, savedAt, tally } = read.data;
				return [{ id, kind, name: this.nameOf(id), summary: { ether, played, savedAt, tally } }];
			})
			.toSorted((one, other) => (other.summary?.savedAt ?? 0) - (one.summary?.savedAt ?? 0));
	}

	/** Reads one save whole. */
	read(id: string, kind: SaveKind): Result<SavedDungeon, UnreadableError> {
		let raw = wrap((): unknown => JSON.parse(this.open().getItem(keyOf(id, kind)) ?? ""));
		if (isFailure(raw)) return failure(new UnreadableError(raw.error.message));
		let parsed = s.parseSafe(SAVED, raw.data);
		if (parsed.success) return success(parsed.value);
		return failure(new UnreadableError(parsed.issues[0]?.message));
	}

	/** Writes a save over the one of the same kind, which stays as it was when the new one does not fit. */
	write(id: string, kind: SaveKind, name: string, saved: SavedDungeon): Result<void, SaveError> {
		return this.#put(() => {
			let storage = this.open();
			storage.setItem(keyOf(id, kind), JSON.stringify(saved));
			storage.setItem(keyOf(id, "name"), name);
		});
	}

	/** Gives a dungeon another name; one without saves has nothing to change yet. */
	rename(id: string, name: string): Result<void, SaveError> {
		return this.#put(() => {
			let storage = this.open();
			let isSaved = (["hand", "auto"] as const).some((kind) => storage.getItem(keyOf(id, kind)));
			if (isSaved) storage.setItem(keyOf(id, "name"), name);
		});
	}

	/** Deletes a save for good, and the name of its dungeon with the last one. */
	delete(id: string, kind: SaveKind): Result<void, SaveError> {
		return this.#put(() => {
			let storage = this.open();
			storage.removeItem(keyOf(id, kind));
			let other: SaveKind = kind === "hand" ? "auto" : "hand";
			if (storage.getItem(keyOf(id, other)) === null) storage.removeItem(keyOf(id, "name"));
		});
	}

	/** The name of a dungeon, empty when it was lost. */
	nameOf(id: string): string {
		let name = wrap(() => this.open().getItem(keyOf(id, "name")) ?? "");
		return isFailure(name) ? "" : name.data;
	}

	#put(write: () => void): Result<void, SaveError> {
		let result = wrap(write);
		if (!isFailure(result)) return success(undefined);
		let isFull = result.error.name === "QuotaExceededError";
		return failure(new SaveError(isFull ? "full" : "blocked", { cause: result.error }));
	}
}

function keyOf(id: string, part: SaveKind | "name"): string {
	return `${PREFIX}${id}:${part}`;
}

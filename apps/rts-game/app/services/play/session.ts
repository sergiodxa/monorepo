/**
 * What goes on around the matches: the games there are to play, the choices of the start screen, the
 * language, and the match being played.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { TypedEventTarget } from "remix/component";

import type { Pack, PackSource } from "~/app/services/engine/pack";
import type { PlayerSetup, Text } from "~/app/services/engine/types";
import type { Words } from "~/resources/locales/en";

import { parsePack, readPack, SOURCES } from "~/app/services/packs";
import { EN } from "~/resources/locales/en";
import { ES } from "~/resources/locales/es";

import { Play } from "./play";

/** The sides of the maps, in tiles. */
export const SIZES = { small: 56, medium: 72, large: 96 } as const;

/** The most rivals a map has room for. */
export const MOST_RIVALS = 3;

/** A rival as the start screen has it; an empty faction is one at random. */
export interface Rival {
	faction: string;
	level: "easy" | "normal";
}

/** The page, from the start screen to a match and back. It dispatches `change` when it looks different. */
export class Session extends TypedEventTarget<{ change: Event }> {
	language: keyof Text = "en";
	packs: Pack[] = [];
	pack: Pack;
	faction = "";
	rivals: Rival[] = [{ faction: "", level: "easy" }];
	size: keyof typeof SIZES = "medium";
	/** The map and the way to play, by their ids in the pack; the first ones when empty. */
	map = "";
	mode = "";
	seed = "";
	isWatching = false;
	play: Play | null = null;
	/** What is wrong with the last pack that was read from a file. */
	problems: ReadonlyArray<string> = [];
	loaded: string | null = null;
	/** Each pack as it was written, to be downloaded again. */
	#sources = new Map<Pack, PackSource | string>();

	constructor() {
		super();
		for (let source of SOURCES) {
			let pack = readPack(source);
			if (isFailure(pack)) continue;
			this.packs.push(pack.data);
			this.#sources.set(pack.data, source);
		}
		this.pack = this.packs[0]!;
	}

	/** The words of the page in its language. */
	get words(): Words {
		return this.language === "es" ? ES : EN;
	}

	/** A text of a pack in the language of the page. */
	say = (text: Text): string => text[this.language];

	/** Takes the first language of the reader the game speaks. */
	speak(languages: ReadonlyArray<string>): void {
		let known = languages.map((tag) => tag.slice(0, 2)).find((tag) => tag === "en" || tag === "es");
		this.language = known === "es" ? "es" : "en";
		this.changed();
	}

	/** Says that something looks different. */
	changed(): void {
		this.dispatchEvent(new Event("change"));
	}

	/** Takes the choices of the start screen, by the names of its controls. */
	read(form: FormData): void {
		let text = (name: string) => {
			let value = form.get(name);
			return typeof value === "string" ? value : "";
		};
		let pack = this.packs.find(({ data }) => data.id === text("pack")) ?? this.pack;
		if (pack !== this.pack) return this.choose(pack);
		this.faction = text("faction");
		this.size = text("size") in SIZES ? (text("size") as keyof typeof SIZES) : "medium";
		this.map = text("map");
		this.mode = text("mode");
		this.seed = text("seed");
		this.isWatching = form.has("watch");
		this.rivals = Array.from({ length: Number(text("rivals")) }, (_, index): Rival => ({
			faction: text(`rival-${index}`),
			level: text(`level-${index}`) === "normal" ? "normal" : "easy",
		}));
		this.changed();
	}

	/** Changes the game, whose factions are others. */
	choose(pack: Pack): void {
		this.pack = pack;
		this.faction = "";
		this.map = "";
		this.mode = "";
		this.rivals = this.rivals.map((rival) => ({ ...rival, faction: "" }));
		this.changed();
	}

	/** Reads a pack from a file and chooses it, or keeps what is wrong with it. */
	async load(file: File): Promise<void> {
		let text = await file.text();
		let pack = parsePack(text);
		if (isFailure(pack)) {
			this.problems = pack.error.problems;
			this.loaded = null;
			return this.changed();
		}
		this.problems = [];
		this.loaded = this.say(pack.data.data.name);
		this.packs = [...this.packs.filter(({ data }) => data.id !== pack.data.data.id), pack.data];
		this.#sources.set(pack.data, text);
		this.choose(pack.data);
	}

	/** The chosen pack as a JSON file, to change it and load it again. */
	file(): File {
		let source = this.#sources.get(this.pack)!;
		let text = typeof source === "string" ? source : JSON.stringify(source, null, "\t");
		return new File([text], `${this.pack.data.id}.json`, { type: "application/json" });
	}

	/** Starts a match with what was chosen. */
	start(): void {
		let factions = Object.keys(this.pack.data.factions);
		let draw = () => factions[Math.floor(Math.random() * factions.length)]!;
		let seed = this.seed.trim() === "" ? String(Math.floor(Math.random() * 1e6)) : this.seed.trim();
		let rivals = this.rivals.map(({ faction, level }): PlayerSetup => {
			return { faction: faction === "" ? draw() : faction, computer: level };
		});
		let { maps, modes } = this.pack.data;
		this.play = new Play({
			pack: this.pack,
			map: this.map || (Object.keys(maps)[0] ?? ""),
			mode: this.mode || (Object.keys(modes)[0] ?? ""),
			seed,
			size: SIZES[this.size],
			players: [
				{
					faction: this.faction === "" ? factions[0]! : this.faction,
					computer: this.isWatching ? "normal" : null,
				},
				...rivals,
			],
			isWatching: this.isWatching,
			words: this.words,
			say: this.say,
		});
		this.changed();
	}

	/** Leaves the match for the start screen. */
	leave(): void {
		this.play = null;
		this.changed();
	}
}

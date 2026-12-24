/**
 * Which build of the game a page runs and which one the player played last, kept in the browser apart
 * from any playthrough, so the title can say that the game changed since then.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess, wrap } from "@sdxc/result";

/** Where the browser keeps the build played last. */
export const VERSION_KEY = "dungeon-game:version";

/** The build this code belongs to, or null on the dev server, whose code changes under one page. */
const BUILD = typeof __BUILD_ID__ === "undefined" ? null : __BUILD_ID__;

/**
 * The name players read for a build, made of when it was built in UTC, so a later build always reads as
 * a later one: `2026.12.24.0935`.
 */
export function nameBuild(build: string): string {
	let [date, time] = new Date(Number.parseInt(build, 36)).toISOString().split("T") as [
		string,
		string,
	];
	return `${date.replaceAll("-", ".")}.${time.slice(0, 5).replace(":", "")}`;
}

/** The version of the game on one page. */
export class Version {
	#build: string | null;
	#played: string | null = null;

	/** Starts with the build of the page. */
	constructor(build: string | null = BUILD) {
		this.#build = build;
	}

	/** The name to show, or null when the page belongs to no build. */
	get name(): string | null {
		return this.#build === null ? null : nameBuild(this.#build);
	}

	/** Finds out which build was played last on this browser. */
	read(): void {
		let kept = wrap(() => localStorage.getItem(VERSION_KEY));
		this.#played = isSuccess(kept) ? kept.data : null;
	}

	/**
	 * Whether the game changed since the player last played. A saved playthrough with no build beside it
	 * comes from before builds were kept, so it counts as an older one; a first visit has nothing to tell.
	 */
	isNews(hasSave: boolean): boolean {
		if (this.#build === null) return false;
		return this.#played === null ? hasSave : this.#played !== this.#build;
	}

	/** Keeps this build as the one played last, which ends its news. */
	play(): void {
		if (this.#build === null) return;
		let build = this.#build;
		this.#played = build;
		wrap(() => localStorage.setItem(VERSION_KEY, build));
	}
}

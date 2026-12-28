/**
 * Which build of the game a page runs and which one the player played last, kept in the browser apart
 * from any playthrough, so the title can say that the game changed since then. While a page stays open
 * it also asks the server for the build being served, to tell the player when theirs fell behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, wrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";

import { UPDATES_PAGE, WIKI_BASE } from "~/config/constants";
import routes from "~/routes/web";

import type { Language } from "./language";

/** Where the browser keeps the build played last. */
export const VERSION_KEY = "dungeon-game:version";

/** How long a page trusts the last answer of the server, in milliseconds: half an hour. */
export const CHECK_EVERY = 30 * 60 * 1000;

/** What the server answers. */
const ANSWER = s.object({ build: s.nullable(s.string()) });

/** When a build was made. A later one is a bigger number, whatever its letters. */
function madeAt(build: string): number {
	return Number.parseInt(build, 36);
}

/** The build a page runs, or null on the dev server, which names none. */
export function runningBuild(): string | null {
	return globalThis.document?.documentElement?.dataset.version ?? null;
}

/** Whether something was written by a later build than the one of this page. */
export function isLater(build: unknown): boolean {
	let running = runningBuild();
	return typeof build === "string" && running !== null && madeAt(build) > madeAt(running);
}

/**
 * The name players read for a build, made of when it was built in UTC, so a later build always reads as
 * a later one: `2026.12.24.0935`.
 */
export function nameBuild(build: string): string {
	let [date, time] = new Date(madeAt(build)).toISOString().split("T") as [string, string];
	return `${date.replaceAll("-", ".")}.${time.slice(0, 5).replace(":", "")}`;
}

/** Where the wiki says what changed in each version, in the language the player reads. */
export function updatesHref(language: Language): string {
	return `${WIKI_BASE}/${language === "en" ? "" : `${language}/`}${UPDATES_PAGE}`;
}

/** The version of the game on one page. */
export class Version {
	/** The build of the page, or null until it is read and on the dev server, which names none. */
	#build: string | null = null;
	#played: string | null = null;
	/** Whether the server has a later build than the one of this page. */
	isBehind = false;
	/** When the server was last asked, which the page's own load counts as. */
	#asked = Date.now();

	/** The name to show, or null when the page belongs to no build. */
	get name(): string | null {
		return this.#build === null ? null : nameBuild(this.#build);
	}

	/** Reads the build the server wrote on the document, and the one played last on this browser. */
	read(): void {
		this.#build = runningBuild();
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

	/**
	 * Asks the server which build it has, answering whether this page just turned out to be behind. Only a
	 * later build counts, since during a deploy some answers still come from the one before. Without an
	 * answer it stays as it was until the next time.
	 */
	async check(signal?: AbortSignal): Promise<boolean> {
		if (this.#build === null || this.isBehind) return false;
		this.#asked = Date.now();
		let body = await wrap(async () => {
			let response = await fetch(new URL(routes.version.href(), location.href), {
				cache: "no-store",
				signal,
			});
			return (await response.json()) as Record<string, unknown>;
		});
		if (isFailure(body)) return false;
		let answer = await validate(body.data, ANSWER);
		if (isFailure(answer) || answer.data.build === null || this.isBehind) return false;
		this.isBehind = madeAt(answer.data.build) > madeAt(this.#build);
		return this.isBehind;
	}

	/**
	 * Checks every half hour for as long as the page has the game, and as soon as the player comes back to
	 * a page that was away for longer, whose clock a phone stops meanwhile.
	 */
	watch(signal: AbortSignal, onBehind: () => void): void {
		if (this.#build === null) return;
		let ask = async () => {
			if (await this.check(signal)) onBehind();
		};
		let timer = setInterval(() => {
			if (!document.hidden) void ask();
		}, CHECK_EVERY);
		signal.addEventListener("abort", () => clearInterval(timer), { once: true });
		document.addEventListener(
			"visibilitychange",
			() => {
				if (!document.hidden && Date.now() - this.#asked >= CHECK_EVERY) void ask();
			},
			{ signal },
		);
	}
}

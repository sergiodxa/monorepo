/**
 * The advisors' side of the page: which matters are open and since when, which few are spoken,
 * and each one's line and advice in the player's language. The matters come from the engine's
 * own reports, changes and statistics; this module only remembers them and picks the words.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {
	AdvisorId,
	Level,
	MatterId,
	Raised,
	RaiseContext,
} from "~/app/services/advisors/matters";
import type { WorldChange } from "~/app/services/simulation/changes";
import type { ParamKind } from "~/app/services/simulation/messages";

import {
	MATTERS,
	levelOf,
	raisedBy,
	raisedByChange,
	raisedByStats,
	variant,
} from "~/app/services/advisors/matters";
import { MONTH, WEEK } from "~/app/services/simulation/calendar";
import { explain } from "~/app/services/simulation/diagnostics";
import { toCentavos } from "~/app/services/simulation/money";
import en from "~/resources/locales/advisors/en";
import es from "~/resources/locales/advisors/es";

import type { Names } from "./engine-messages";
import type { Locale } from "./language";
import type { WorldView } from "./view";

import { formatParam } from "./engine-messages";
import { lastMonthNet } from "./view";

/** A matter the city has raised, with when it opened and whether one event raised it. */
export interface OpenMatter extends Raised {
	/** The minute it opened; how long it has held sets how pressing it sounds. */
	opened: number;
	/** Raised by one engine change rather than by the city's standing reports. */
	event: boolean;
}

/** The open matters, by id. */
export type Matters = ReadonlyMap<MatterId, OpenMatter>;

/** At most this many advisors speak at once. */
export const SPEAKERS = 3;

/** At most this many matters one advisor raises at once. */
export const LINES_EACH = 2;

/** How long a matter raised by a single event stays open. */
const EVENT_OPEN = MONTH;

/** The rank of each level, most pressing first. */
const LEVEL_RANK: Readonly<Record<Level, number>> = { severe: 0, lasting: 1, first: 2 };

/** What the engine's standing reports and statistics raise about the city now. */
export function standing(view: WorldView): Raised[] {
	let context: RaiseContext = { net: toCentavos(lastMonthNet(view)), government: view.player };
	return [
		...explain(view.diagnostics).flatMap((report) => raisedBy(report, context)),
		...raisedByStats(view.stats),
	];
}

/** What the engine's changes raise, each an event that stays open a month. */
export function raisedByChanges(view: WorldView, changes: ReadonlyArray<WorldChange>): Raised[] {
	return changes.flatMap((change) => raisedByChange(change, { government: view.player }));
}

/**
 * The open matters after the city raised `now` and the changes raised `events` at minute
 * `time`. A standing matter keeps its opening minute while it holds and closes once nothing raises
 * it; an event opens again when raised again and closes a month after.
 */
export function track(
	open: Matters,
	now: ReadonlyArray<Raised>,
	events: ReadonlyArray<Raised>,
	time: number,
): Map<MatterId, OpenMatter> {
	let next = new Map<MatterId, OpenMatter>();
	for (let entry of open.values()) {
		if (entry.event && time - entry.opened < EVENT_OPEN) next.set(entry.matter, entry);
	}
	for (let raised of now) {
		let before = open.get(raised.matter);
		let opened = before === undefined || before.event ? time : before.opened;
		let severe = (next.get(raised.matter)?.severe ?? false) || raised.severe;
		next.set(raised.matter, { ...raised, severe, opened, event: false });
	}
	for (let raised of events) next.set(raised.matter, { ...raised, opened: time, event: true });
	return next;
}

/** Whole months a matter has held at minute `time`. */
function heldMonths(entry: OpenMatter, time: number): number {
	return Math.floor((time - entry.opened) / MONTH);
}

/** The level a matter speaks at minute `time`. */
export function levelAt(entry: OpenMatter, time: number): Level {
	return levelOf(entry.matter, entry.severe, heldMonths(entry, time));
}

/** The open matters, the most pressing first, then problems before warnings and news, then oldest. */
function ranked(open: Matters, time: number): OpenMatter[] {
	return [...open.values()].sort(
		(a, b) =>
			LEVEL_RANK[levelAt(a, time)] - LEVEL_RANK[levelAt(b, time)] ||
			TONE_RANK[MATTERS[a.matter].tone] - TONE_RANK[MATTERS[b.matter].tone] ||
			a.opened - b.opened,
	);
}

/** One advisor with what they raise, most pressing first. */
export interface Conversation {
	advisor: AdvisorId;
	matters: OpenMatter[];
}

/**
 * Who speaks now: the advisors whose most pressing matter ranks highest, at most `SPEAKERS`,
 * each with at most `LINES_EACH` matters in rank order.
 */
export function conversations(open: Matters, time: number): Conversation[] {
	let byAdvisor = new Map<AdvisorId, OpenMatter[]>();
	for (let entry of ranked(open, time)) {
		let advisor = MATTERS[entry.matter].advisor;
		let list = byAdvisor.get(advisor);
		if (list === undefined) byAdvisor.set(advisor, [entry]);
		else if (list.length < LINES_EACH) list.push(entry);
	}
	return [...byAdvisor].slice(0, SPEAKERS).map(([advisor, matters]) => ({ advisor, matters }));
}

/** When the player last heard each matter, and at what level. */
export type Heard = ReadonlyMap<MatterId, { level: Level; at: number }>;

/** Whether a matter has news for the player: unheard, risen a level, or a week since it was heard. */
export function unheard(entry: OpenMatter, heard: Heard, time: number): boolean {
	let last = heard.get(entry.matter);
	if (last === undefined) return true;
	return LEVEL_RANK[levelAt(entry, time)] < LEVEL_RANK[last.level] || time - last.at >= WEEK;
}

/** The advisors speaking now who have something the player has not heard. */
export function waiting(talks: ReadonlyArray<Conversation>, heard: Heard, time: number): number {
	return talks.filter((talk) => talk.matters.some((entry) => unheard(entry, heard, time))).length;
}

/** `heard` once the player has read every matter of `talks` at minute `time`. */
export function hear(
	heard: Heard,
	talks: ReadonlyArray<Conversation>,
	time: number,
): Map<MatterId, { level: Level; at: number }> {
	let next = new Map(heard);
	for (let entry of talks.flatMap((talk) => talk.matters)) {
		if (unheard(entry, heard, time))
			next.set(entry.matter, { level: levelAt(entry, time), at: time });
	}
	return next;
}

/** Problems before what is coming, and good news last. */
const TONE_RANK = { problem: 0, warning: 1, good: 2 } as const;

/** The advisor who raises a matter and the matter's name within their lines. */
export function partsOf(matter: MatterId): { advisor: AdvisorId; name: string } {
	let advisor = MATTERS[matter].advisor;
	return { advisor, name: matter.slice(advisor.length + 1) };
}

/** A matter's lines in the bundle of `locale`'s language, keyed by level. */
function linesOf(locale: Locale, matter: MatterId): Record<string, unknown> {
	let bundle = locale.language === "es" ? es : en;
	let { advisor, name } = partsOf(matter);
	let byAdvisor = (
		bundle.matters as unknown as Record<string, Record<string, Record<string, unknown>>>
	)[advisor];
	return byAdvisor?.[name] ?? {};
}

/** What a matter's advisor says and suggests, written out. */
export interface Speech {
	matter: MatterId;
	advisor: AdvisorId;
	tone: "problem" | "warning" | "good";
	level: Level;
	line: string;
	advice: string | null;
}

/**
 * The words for `entry` at minute `time`: the level's variant for this month, and the advice,
 * each quoting only the figures the matter carries.
 */
export function speak(locale: Locale, names: Names, entry: OpenMatter, time: number): Speech {
	let { advisor, name } = partsOf(entry.matter);
	let level = levelAt(entry, time);
	let lines = linesOf(locale, entry.matter);
	let variants = Object.keys((lines[level] ?? {}) as object).sort();
	let key = variants[variant(entry.matter, level, Math.floor(time / MONTH), variants.length)];
	let values = paramValues(locale, names, entry);
	let translate = locale.t as (key: string, values: Record<string, string | number>) => string;
	let base = `advisors.matters.${advisor}.${name}`;
	return {
		matter: entry.matter,
		advisor,
		tone: MATTERS[entry.matter].tone,
		level,
		line: key === undefined ? entry.matter : translate(`${base}.${level}.${key}`, values),
		advice: typeof lines.advice === "string" ? translate(`${base}.advice`, values) : null,
	};
}

/** A matter's figures as its lines quote them: counts stay numbers for plurals, the rest formatted. */
function paramValues(
	locale: Locale,
	names: Names,
	entry: OpenMatter,
): Record<string, string | number> {
	let kinds = MATTERS[entry.matter].params as Readonly<Record<string, ParamKind>>;
	let values: Record<string, string | number> = {};
	for (let [param, kind] of Object.entries(kinds)) {
		let value = entry.params[param];
		if (value === undefined) continue;
		values[param] =
			kind === "count" && typeof value === "number"
				? value
				: formatParam(kind, value, { locale, names, params: entry.params });
	}
	return values;
}

/**
 * What a quiet advisor says when the player asks, a different variant each month, or null while
 * the bundle has no such line for them.
 */
export function quietLine(locale: Locale, advisor: AdvisorId, time: number): string | null {
	let bundle = locale.language === "es" ? es : en;
	let person = (bundle.people as unknown as Record<string, { quiet?: Record<string, string> }>)[
		advisor
	];
	let variants = Object.keys(person?.quiet ?? {}).sort();
	if (variants.length === 0) return null;
	let index = variant(
		`${advisor}.quiet` as MatterId,
		"first",
		Math.floor(time / MONTH),
		variants.length,
	);
	let translate = locale.t as (key: string) => string;
	return translate(`advisors.people.${advisor}.quiet.${variants[index]}`);
}

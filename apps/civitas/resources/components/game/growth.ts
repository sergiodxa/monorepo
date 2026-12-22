/**
 * Why the city stopped growing, read from the engine's development records: the zones with
 * demand where nothing started, the engine's own messages about them, and the reasons that
 * kept developers off their lots. The page turns the reasons into advice and judges no rule.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ZoneName } from "~/app/services/simulation/catalog";
import type {
	DevelopmentReport,
	Diagnostics,
	LotBlock,
} from "~/app/services/simulation/diagnostics";
import type { Message } from "~/app/services/simulation/messages";

import { MONTH } from "~/app/services/simulation/calendar";
import { emptyDiagnostics, explain } from "~/app/services/simulation/diagnostics";

import type { WorldView } from "./view";

/** A stalled city: what the engine says about it and what is holding each zone back. */
export interface Stall {
	/** The engine's message for each zone whose lots something blocks. */
	messages: Message[];
	/** Every reason that kept a developer off a lot, in the engine's checking order. */
	blocks: LotBlock[];
	/** Zones with demand and no free zoned land at all. */
	unzoned: ZoneName[];
}

/** The reasons a player can act on; a lot waiting only for demand is not a stall. */
const STALLING_BLOCKS: ReadonlyArray<LotBlock> = [
	"no-road",
	"site",
	"electricity",
	"water",
	"funds",
];

/**
 * The city's stall, or null while developers are building or nothing they need is missing.
 * A zone stalls on a day it had demand and started nothing.
 */
export function findStall(diagnostics: Diagnostics): Stall | null {
	let stalled = diagnostics.development.filter(
		(report) => report.demand > 0 && Object.keys(report.started).length === 0,
	);
	let blocked = stalled.filter((report) => blocksOf(report).length > 0);
	let unzoned = stalled
		.filter((report) => report.survey === null || report.survey.lots === 0)
		.map((report) => report.zone);
	if (blocked.length === 0 && unzoned.length === 0) return null;
	let present = new Set(blocked.flatMap(blocksOf));
	return {
		messages: explain({ ...emptyDiagnostics(), development: blocked }),
		blocks: STALLING_BLOCKS.filter((block) => present.has(block)),
		unzoned,
	};
}

/** The stalling reasons holding at least one of the zone's lots. */
function blocksOf(report: DevelopmentReport): LotBlock[] {
	let blocked = report.survey?.blocked ?? {};
	return STALLING_BLOCKS.filter((block) => (blocked[block] ?? 0) > 0);
}

/**
 * Whether the city's stall is worth a notice: a city with anything under construction is still
 * growing, and a city gets a month from when play began to start its first building.
 */
export function noticesStall(
	view: Pick<WorldView, "time" | "buildings">,
	playedFrom: number,
): boolean {
	if (view.time < playedFrom + MONTH) return false;
	for (let building of view.buildings.values()) {
		if (building.status === "construction") return false;
	}
	return true;
}

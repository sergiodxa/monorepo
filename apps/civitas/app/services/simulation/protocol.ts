/**
 * The messages the page and the simulation's Web Worker exchange. The page sends requests, the
 * worker answers with a full snapshot once and then a stream of incremental changes, so the
 * page keeps a mirror of the world without ever running a rule itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BusLinePreview } from "./bus-riders";
import type { BusLineSuggestion } from "./bus-suggestion";
import type { WorldChange } from "./changes";
import type {
	Command,
	ConnectionOffer,
	RejectionCode,
	RejectionDetail,
	SewerOffers,
	ShapeSummary,
	TrunkMain,
} from "./commands";
import type { DiagnosticsSummary } from "./diagnostics";
import type { FloodRisk } from "./flood-risk";
import type { Point } from "./geometry";
import type { HouseholdsMap } from "./housing";
import type { ParcelsOffered } from "./land-sales";
import type { LandUse, LandValue, LandValueMap } from "./land-value";
import type { Message } from "./messages";
import type { NeighbourhoodLabels } from "./neighbourhoods";
import type { PowerTerms } from "./power-offers";
import type { ReservoirSummary } from "./reservoirs";
import type { DredgeOutlook, DredgeUnderWay } from "./river-quality";
import type { Sewerage } from "./sewerage";
import type { SavedWorldState, WorldConfig, WorldState } from "./types";
import type { RunningCost } from "./wages";
import type { WellOption } from "./well-offers";

/** A building's monthly cost, with the government that pays it when that is not the city. */
export interface CityRunningCost extends RunningCost {
	payer?: string;
}

/**
 * The version of the messages below. It rises whenever a message changes shape, and the page
 * keeps an adapter for every version an archived engine still speaks.
 */
export const PROTOCOL_VERSION = 2;

/** How fast time runs: 0 pauses, and each step up is four times faster than the last. */
export type Speed = 0 | 1 | 2 | 3 | 4;

/** A request from the page to the worker. */
export type ClientMessage =
	/**
	 * Founds a world from `config`, or resumes `save`, of any save version, when one is given.
	 * `scenario` names a core scenario to found instead of the default, developed ones included.
	 */
	| {
			type: "init";
			config?: Partial<WorldConfig>;
			save?: SavedWorldState;
			/** A save as `encodeSave` wrote it, decoded in the worker; engines with `save-bytes`. */
			saveBytes?: Uint8Array;
			scenario?: string;
	  }
	/** Applies a command; the worker answers with a `result` carrying the same `id`. */
	| { type: "command"; id: number; command: Command }
	/**
	 * Validates a command without applying it, answered by a `result` with the same `id`. With
	 * `snap`, a building that needs the water's edge is previewed at the nearest spot that has it.
	 */
	| { type: "preview"; id: number; command: Command; snap?: boolean }
	| { type: "set-speed"; speed: Speed }
	/** Advances `ticks` ticks at once, whatever the speed, for stepping while paused. */
	| { type: "step"; ticks: number }
	/** Asks for the whole state, answered by `saved` with the same `id`. */
	| { type: "save"; id: number }
	/** Asks for the world as a binary save, answered by `saved-bytes`; engines with `save-bytes`. */
	| { type: "save-bytes"; id: number }
	/** Asks why the city is as it is, answered by `diagnostics` with the same `id`. */
	| { type: "diagnostics"; id: number }
	/** Asks how deep storms would flood each tile, answered by `flood-risk` with the same `id`. */
	| { type: "flood-risk"; id: number }
	/** Asks a use's land value on every 40 m cell, answered by `land-value` with the same `id`. */
	| { type: "land-value"; id: number; use: LandUse }
	/** Asks what one place is worth and why, answered by `land-value-at` with the same `id`. */
	| { type: "land-value-at"; id: number; point: Point; use: LandUse }
	/** Asks where each social class lives, answered by `households` with the same `id`. */
	| { type: "households"; id: number }
	/** Asks which parcels the player's city may buy now, answered by `parcels` with the same `id`. */
	| { type: "parcels"; id: number }
	/** Asks today's terms of every power type, answered by `power-terms` with the same `id`. */
	| { type: "power-terms"; id: number }
	/** Asks what every public building costs to run a month, answered by `running-costs`. */
	| { type: "running-costs"; id: number }
	/**
	 * Asks today's sewerage and what sewering each neighbourhood would cost, answered by
	 * `sewerage` with the same `id`.
	 */
	| { type: "sewerage"; id: number }
	/** Asks what dredging the river from column `from` to `to` would cost and change. */
	| { type: "dredge-outlook"; id: number; from: number; to: number }
	/** Asks the wells the player's town could sink today, answered by `wells` with the same `id`. */
	| { type: "wells"; id: number }
	/** Asks for the next bus line worth drawing, answered by `bus-line-suggestion`. */
	| { type: "suggest-bus-line"; id: number };

/** The worker's answer to a `command` or `preview`. */
export interface ResultMessage {
	type: "result";
	id: number;
	ok: boolean;
	cost?: number;
	/** The part of `cost` paid for crossing land outside the city's jurisdiction. */
	rightOfWay?: number;
	/** Whole centavos paid back to the city, as for the buses sold when a line shrinks or stops. */
	refund?: number;
	/** Where a snapped preview placed the building, which a placement then sends. */
	snapped?: Point;
	/** The tiles the command touches, which the page highlights as its ghost. */
	tiles?: Point[];
	/** The bill an accepted command became, when it waits for a chamber's vote. */
	bill?: string;
	/**
	 * For a reservoir, what it holds and releases and everything it drowns: on its preview, and on
	 * the refusal that waits for the player to confirm flooding homes.
	 */
	reservoir?: ReservoirSummary;
	/**
	 * On the preview of a source no line of the city's reaches: the lines that would join it,
	 * which the placement lays and pays for when sent again with `connect`.
	 */
	connection?: ConnectionOffer;
	/** On the preview of a reception station, its trunk main from the map's edge, in its cost. */
	trunk?: TrunkMain;
	/** On the preview or receipt of a bus line, what it would run, cost and carry. */
	busLine?: BusLinePreview;
	/**
	 * On the preview of shaping ground, the slope round it, what moves up or down, and what holds;
	 * also on the refusal of one the city cannot pay for.
	 */
	shape?: ShapeSummary;
	/** What the player should know before going ahead, none of which stops the command. */
	warnings?: Message[];
	/** Why it was refused, as a catalogue message, with the figures a measuring rule compared. */
	error?: {
		code: RejectionCode;
		reason: Message;
		detail?: RejectionDetail;
	};
}

/** A message from the worker to the page. */
export type WorkerMessage =
	/** The whole world, sent after `init`; changes apply on top of the latest one. */
	| {
			type: "snapshot";
			state: WorldState;
			labels?: NeighbourhoodLabels;
			blockGreen: number[];
			riverDredging: DredgeUnderWay[];
	  }
	/**
	 * Sent right after every snapshot: the worker is building the caches the clock reads, and
	 * answers requests and runs time only once `warmed` follows.
	 */
	| { type: "warming" }
	/** The city behind the latest snapshot is warmed, and requests and time now go ahead. */
	| { type: "warmed" }
	| { type: "changes"; changes: WorldChange[] }
	| ResultMessage
	| { type: "saved"; id: number; state: WorldState }
	/** A binary save naming this engine, transferred rather than copied. */
	| { type: "saved-bytes"; id: number; bytes: Uint8Array }
	/** Every system's latest record and the catalogue messages built from them. */
	| { type: "diagnostics"; id: number; diagnostics: DiagnosticsSummary }
	/** The flood depths per tile for the 10-year and 100-year storms; zeros with hazards off. */
	| { type: "flood-risk"; id: number; risk: FloodRisk }
	/** A use's land value per cell, for the land-value overlay. */
	| { type: "land-value"; id: number; map: LandValueMap }
	/** One place's land value with every effect that raises or lowers it, largest first. */
	| { type: "land-value-at"; id: number; value: LandValue }
	/** Residents per class and their median rent burden in every district. */
	| { type: "households"; id: number; map: HouseholdsMap }
	/**
	 * The parcels beyond the limits on offer now, empty on an open map: sent after the snapshot,
	 * whenever the offer changes, and with `id` in answer to a request.
	 */
	| ({ type: "parcels"; id?: number } & ParcelsOffered)
	/**
	 * Each power type's cost per kWh, payback, contract terms and gate at this month's prices,
	 * keyed by building type; a type that makes no power is left out.
	 */
	| { type: "power-terms"; id: number; terms: Record<string, PowerTerms> }
	| { type: "running-costs"; id: number; costs: Record<string, CityRunningCost> }
	/**
	 * Which buildings drain to a sewer or a cesspit and how well, what each sewer network treats,
	 * and each neighbourhood's offer to sewer its streets, keyed by neighbourhood id.
	 */
	| { type: "sewerage"; id: number; sewerage: Sewerage; offers: SewerOffers }
	/** Each well the town could sink, cheapest per m³ over ten years first; empty without an aquifer. */
	| { type: "wells"; id: number; offers: WellOption[] }
	/** A dredge's price, time and effect on each reach; null where the drag reaches no river. */
	| { type: "dredge-outlook"; id: number; outlook: DredgeOutlook | null }
	/**
	 * The line the city would gain most from, as waypoints, buses an hour and its preview; null
	 * when no corridor has drivers a bus would win, with the reason the advisor gives.
	 */
	| {
			type: "bus-line-suggestion";
			id: number;
			suggestion: BusLineSuggestion | null;
			/** When there is none, the advisor's reason as `transit.no-corridor`; null otherwise. */
			none: Message | null;
	  }
	/** The engine stopped, paused, and answers nothing more until the next `init`. */
	| { type: "failed"; failure: EngineFailure };

/**
 * Why the engine stopped. `invalid-save` is a save it could not restore, and `crashed` a tick or
 * request that threw; the world it held is never sent after a crash, so a page's last save stays
 * the last good one.
 */
export interface EngineFailure {
	code: "invalid-save" | "crashed";
	/** Minutes since the founding the world had reached, or null when no world was restored. */
	time: number | null;
	/** For `invalid-save`, the check the save broke: an invariant's name, `shape` or `unreadable`. */
	check?: string;
	/** The error's own text, for a bug report; written for developers, in English. */
	detail: string;
}

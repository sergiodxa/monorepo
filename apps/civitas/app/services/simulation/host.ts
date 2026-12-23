/**
 * Runs a simulation on behalf of a page: answers its protocol messages, paces the clock at the
 * chosen speed and posts the changes each frame produced. It reaches its runtime only through a
 * `post` function and a `Clock`, so a test drives it in Node with a fake clock and no Worker.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import { coreContent } from "~/app/services/content/core";
import { decodeSave, encodeSave } from "~/app/services/engines/save-bytes";

import type { Command } from "./commands";
import type { Point } from "./geometry";
import type { ClientMessage, EngineFailure, ResultMessage, Speed, WorkerMessage } from "./protocol";
import type { WorldConfig } from "./types";

import { noCorridorReason } from "./bus-advice";
import { suggestLine } from "./bus-suggestion";
import { sewerOffers, shoreSiteNear } from "./commands";
import { Simulation } from "./engine";
import { floodRisk } from "./flood-risk";
import { foundScenario } from "./founding";
import { householdsMap } from "./housing";
import { refuseUncontrolled } from "./institutions";
import { offeredParcels, offerSignature } from "./land-sales";
import { landValueAt, landValueMap } from "./land-value";
import { blockGreenTiles } from "./lots";
import { message as engineMessage } from "./messages";
import { neighbourhoodLabels } from "./neighbourhoods";
import { powerTerms } from "./power-offers";
import { dredgeOutlook, dredgesUnderWay } from "./river-quality";
import { DEFAULT_SETTINGS, MAP_SIZES } from "./settings";
import { sewerageOf } from "./sewerage";
import { restoreState } from "./start";
import { collegePayer } from "./systems/higher-education";
import { runningCost, wageRates } from "./wages";
import { wellOptions } from "./well-offers";

/** Where the host reads the time and schedules its next frame. */
export interface Clock {
	/** Milliseconds from any fixed origin; only differences are read. */
	now(): number;
	/** Calls `callback` once, about a frame from now, and returns a function that cancels it. */
	schedule(callback: () => void): () => void;
}

/** Real milliseconds one simulated hour takes at speed 1. */
export const MS_PER_HOUR_AT_SPEED_1 = 250;

/** How many times faster each speed runs than speed 1. */
export const SPEED_MULTIPLIERS: Readonly<Record<Speed, number>> = {
	0: 0,
	1: 1,
	2: 4,
	3: 16,
	4: 64,
};

/**
 * The most ticks one frame runs. A frame that arrives late, after the tab slept, catches up at
 * most this far, so the page never freezes on a backlog.
 */
export const MAX_TICKS_PER_FRAME = 64;

/** A frame every ~16 ms through `setTimeout`, which every worker runtime provides. */
export const TIMEOUT_CLOCK: Clock = {
	now: () => performance.now(),
	schedule(callback) {
		let timer = setTimeout(callback, 16);
		return () => clearTimeout(timer);
	},
};

/**
 * One simulation and the page it serves. Every message that changes the world is followed by
 * a `changes` message, so the page's mirror stays exactly one flush behind at most.
 */
export class SimulationHost {
	#post: (message: WorkerMessage, transfer?: Transferable[]) => void;
	#clock: Clock;
	#engine: string;
	/** Messages that arrived while a binary save was decoding, answered once it starts. */
	#queued: ClientMessage[] | null = null;
	/** Rises with every `init`, so a save that finishes decoding after a newer one is dropped. */
	#generation = 0;
	#simulation: Simulation | null = null;
	#speed: Speed = 0;
	/** The offer signature the page last received parcels for; null before any. */
	#offered: string | null = null;
	#cancel: (() => void) | null = null;
	#last = 0;
	/** Fractional ticks owed from earlier frames, so slow speeds keep their exact pace. */
	#owed = 0;
	/** Set when the engine stopped; every message but `init` is ignored until the next one. */
	#failed = false;

	/**
	 * @param post Delivers a message to the page, transferring the buffers in `transfer`.
	 * @param clock Paces time; the default schedules frames with `setTimeout`.
	 * @param engine The engine version binary saves name as their writer.
	 */
	constructor(
		post: (message: WorkerMessage, transfer?: Transferable[]) => void,
		clock: Clock = TIMEOUT_CLOCK,
		engine = "dev",
	) {
		this.#post = post;
		this.#clock = clock;
		this.#engine = engine;
	}

	/** The running simulation, or null before `init`. */
	get simulation(): Simulation | null {
		return this.#simulation;
	}

	get speed(): Speed {
		return this.#speed;
	}

	/**
	 * Answers one message from the page; anything before `init` other than `init` is ignored, and
	 * so is anything after a failure. A message that throws stops the engine with `crashed`.
	 */
	handle(message: ClientMessage) {
		if (message.type === "init") return this.#init(message);
		if (this.#queued !== null) return void this.#queued.push(message);
		let simulation = this.#simulation;
		if (simulation === null || this.#failed) return;
		try {
			this.#answer(simulation, message);
		} catch (error) {
			this.#fail({ code: "crashed", time: simulation.time, detail: describeError(error) });
		}
	}

	#answer(simulation: Simulation, message: Exclude<ClientMessage, { type: "init" }>) {
		if (message.type === "command" || message.type === "preview") {
			let refused = refuseUncontrolled(simulation.world.data, message.command);
			if (refused !== null) return this.#post(toResult(message.id, refused));
		}
		if (message.type === "command") return this.#command(simulation, message.id, message.command);
		if (message.type === "preview") {
			let snapped = message.snap === true ? shoreSnap(simulation, message.command) : null;
			let command = snapped === null ? message.command : { ...message.command, ...snapped };
			let result = toResult(message.id, simulation.preview(command));
			return this.#post(snapped === null ? result : { ...result, snapped });
		}
		if (message.type === "set-speed") return this.#setSpeed(message.speed);
		if (message.type === "step") {
			simulation.advance(Math.max(0, Math.floor(message.ticks)));
			return this.#flush();
		}
		if (message.type === "diagnostics") {
			return this.#post({
				type: "diagnostics",
				id: message.id,
				diagnostics: simulation.diagnostics(),
			});
		}
		if (message.type === "flood-risk") {
			return this.#post({ type: "flood-risk", id: message.id, risk: floodRisk(simulation.world) });
		}
		if (message.type === "land-value") {
			let map = landValueMap(simulation.world, message.use);
			return this.#post({ type: "land-value", id: message.id, map });
		}
		if (message.type === "land-value-at") {
			let value = landValueAt(simulation.world, message.point, message.use);
			return this.#post({ type: "land-value-at", id: message.id, value });
		}
		if (message.type === "households") {
			return this.#post({
				type: "households",
				id: message.id,
				map: householdsMap(simulation.world),
			});
		}
		if (message.type === "parcels") {
			this.#offered = offerSignature(simulation.world);
			return this.#post({ type: "parcels", id: message.id, ...offeredParcels(simulation.world) });
		}
		if (message.type === "power-terms") {
			let { world } = simulation;
			let terms = Object.fromEntries(
				Object.keys(world.content.buildings).flatMap((id) => {
					let found = powerTerms(world, id);
					return found === null ? [] : [[id, found] as const];
				}),
			);
			return this.#post({ type: "power-terms", id: message.id, terms });
		}
		if (message.type === "running-costs") {
			let { world } = simulation;
			let rates = wageRates(world);
			let costs = Object.fromEntries(
				Object.values(world.content.buildings).flatMap((type) => {
					if (type.developer !== "government") return [];
					let cost = runningCost(world, type.id, rates);
					if (cost === null) return [];
					let payer = collegePayer(world, type.id);
					return [[type.id, typeof payer === "string" ? { ...cost, payer } : cost] as const];
				}),
			);
			return this.#post({ type: "running-costs", id: message.id, costs });
		}
		if (message.type === "sewerage") {
			let { world } = simulation;
			return this.#post({
				type: "sewerage",
				id: message.id,
				sewerage: sewerageOf(world),
				offers: sewerOffers(world, simulation.player),
			});
		}
		if (message.type === "dredge-outlook") {
			let outlook = dredgeOutlook(simulation.world, message.from, message.to);
			return this.#post({ type: "dredge-outlook", id: message.id, outlook });
		}
		if (message.type === "wells") {
			let { world } = simulation;
			let government = world.data.governments[simulation.player];
			let offers = government === undefined ? [] : wellOptions(world, government);
			return this.#post({ type: "wells", id: message.id, offers });
		}
		if (message.type === "suggest-bus-line") {
			let { world } = simulation;
			let suggestion = suggestLine(world);
			let none =
				suggestion === null
					? engineMessage("transit.no-corridor", { reason: noCorridorReason(world) })
					: null;
			return this.#post({ type: "bus-line-suggestion", id: message.id, suggestion, none });
		}
		if (message.type === "save-bytes") return void this.#saveBytes(simulation, message.id);
		this.#post({ type: "saved", id: message.id, state: simulation.snapshot() });
	}

	/** Encodes the world as it is now, so ticks run while it compresses change nothing in it. */
	async #saveBytes(simulation: Simulation, id: number) {
		let state = simulation.snapshot();
		let time = simulation.time;
		try {
			let bytes = await encodeSave(this.#engine, state);
			this.#post({ type: "saved-bytes", id, bytes }, [bytes.buffer]);
		} catch (error) {
			this.#fail({ code: "crashed", time, detail: describeError(error) });
		}
	}

	/** Stops the clock; the simulation stays as it is. */
	dispose() {
		this.#cancel?.();
		this.#cancel = null;
	}

	/** Pauses for good and tells the page why; the world it held is never sent again. */
	#fail(failure: EngineFailure) {
		this.#failed = true;
		this.#speed = 0;
		this.dispose();
		this.#post({ type: "failed", failure });
	}

	#init(message: Extract<ClientMessage, { type: "init" }>) {
		this.dispose();
		this.#failed = false;
		this.#simulation = null;
		this.#queued = null;
		let generation = ++this.#generation;
		if (message.saveBytes === undefined) return this.#begin(message);
		this.#queued = [];
		void this.#resume(message, message.saveBytes, generation);
	}

	/**
	 * Decodes a binary save, then starts it and answers every message that arrived meanwhile;
	 * dropped when a newer `init` came first.
	 */
	async #resume(
		message: Extract<ClientMessage, { type: "init" }>,
		bytes: Uint8Array,
		generation: number,
	) {
		let file = await decodeSave(bytes);
		if (generation !== this.#generation) return;
		let queued = this.#queued ?? [];
		this.#queued = null;
		if (file === null) {
			let detail = "The save's bytes are not a readable save";
			return this.#fail({ code: "invalid-save", time: null, check: "unreadable", detail });
		}
		let { saveBytes: _bytes, ...rest } = message;
		this.#begin({ ...rest, save: file.state });
		for (let next of queued) this.handle(next);
	}

	/**
	 * Starts the world `message` describes, with any binary save already decoded. A restored
	 * world's snapshot is posted before its caches are built, so the city shows while they warm,
	 * and every request after it is answered from a warmed world.
	 */
	#begin(message: Extract<ClientMessage, { type: "init" }>) {
		let started = this.#start(message);
		if (started === null) return;
		this.#simulation = started;
		this.#simulation.takeChanges();
		this.#post({
			type: "snapshot",
			state: this.#simulation.snapshot(),
			labels: neighbourhoodLabels(this.#simulation.world),
			blockGreen: blockGreenTiles(this.#simulation.world),
			riverDredging: dredgesUnderWay(this.#simulation.world),
		});
		this.#post({ type: "warming" });
		this.#simulation.warm();
		this.#post({ type: "warmed" });
		this.#offered = null;
		this.#offerParcels();
		if (this.#speed > 0) this.#run();
	}

	#command(simulation: Simulation, id: number, command: Command) {
		this.#post(toResult(id, simulation.submit(command)));
		this.#flush();
	}

	#setSpeed(speed: Speed) {
		if (!(speed in SPEED_MULTIPLIERS)) return;
		this.#speed = speed;
		this.dispose();
		if (speed > 0) this.#run();
	}

	/**
	 * A new world, or the save restored, repaired and checked; null after posting why a save
	 * could not start.
	 */
	#start(message: Extract<ClientMessage, { type: "init" }>): Simulation | null {
		let time = typeof message.save?.time === "number" ? message.save.time : null;
		try {
			if (message.save === undefined && message.scenario !== undefined) {
				return this.#found(message.scenario, message.config ?? {});
			}
			if (message.save === undefined) return Simulation.create(sized(message.config ?? {}));
			let started = restoreState(message.save, { warm: false });
			if (!isFailure(started)) return started.data;
			let { invariant, message: detail } = started.error;
			this.#fail({ code: "invalid-save", time, check: invariant, detail });
		} catch (error) {
			let code = message.save === undefined ? ("crashed" as const) : ("invalid-save" as const);
			let check = code === "invalid-save" ? { check: "unreadable" } : {};
			this.#fail({ code, time, ...check, detail: describeError(error) });
		}
		return null;
	}

	/**
	 * Founds the core scenario `id` with `config`, built out first when it is a developed start;
	 * null after posting why an unknown or refused scenario could not start.
	 */
	#found(id: string, config: Partial<WorldConfig>): Simulation | null {
		let content = coreContent();
		let scenario = content.scenarios[id];
		if (scenario === undefined) {
			this.#fail({ code: "crashed", time: null, detail: `No core scenario ${id}` });
			return null;
		}
		let founded = foundScenario(sized(config), scenario, { content });
		if (!isFailure(founded)) return founded.data;
		this.#fail({ code: "crashed", time: null, detail: describeError(founded.error) });
		return null;
	}

	#run() {
		this.#last = this.#clock.now();
		this.#owed = 0;
		this.#cancel = this.#clock.schedule(() => this.#frame());
	}

	/** Runs the ticks the elapsed time owes at the current speed, then posts their changes. */
	#frame() {
		let simulation = this.#simulation;
		if (simulation === null || this.#speed === 0 || this.#failed) return;
		let now = this.#clock.now();
		let minutesPerTick = simulation.world.data.config.minutesPerTick;
		let msPerTick = (MS_PER_HOUR_AT_SPEED_1 * minutesPerTick) / 60;
		this.#owed += ((now - this.#last) * SPEED_MULTIPLIERS[this.#speed]) / msPerTick;
		this.#last = now;
		let ticks = Math.min(MAX_TICKS_PER_FRAME, Math.floor(this.#owed));
		this.#owed = ticks === MAX_TICKS_PER_FRAME ? 0 : this.#owed - ticks;
		if (ticks > 0) {
			try {
				simulation.advance(ticks);
			} catch (error) {
				return this.#fail({ code: "crashed", time: simulation.time, detail: describeError(error) });
			}
			this.#flush();
		}
		this.#cancel = this.#clock.schedule(() => this.#frame());
	}

	#flush() {
		let changes = this.#simulation?.takeChanges() ?? [];
		if (changes.length > 0) this.#post({ type: "changes", changes });
		this.#offerParcels();
	}

	/** Sends the parcels on offer when they may have changed since the page last had them. */
	#offerParcels() {
		let simulation = this.#simulation;
		if (simulation === null || simulation.world.data.limits === undefined) return;
		let signature = offerSignature(simulation.world);
		if (signature === this.#offered) return;
		this.#offered = signature;
		this.#post({ type: "parcels", ...offeredParcels(simulation.world) });
	}
}

/** A command's outcome as the protocol carries it. */
/**
 * The nearest spot within reach where a building needing the coast or the water's edge stands,
 * when the pointer's own spot lacks it; null for any other command, or with no such spot near.
 */
function shoreSnap(simulation: Simulation, command: Command): Point | null {
	if (command.type !== "place-building") return null;
	let site = simulation.world.content.buildings[command.building]?.site;
	if (site?.coastal !== true && site?.waterside !== true) return null;
	let spot = shoreSiteNear(simulation.world, command.actor, command.building, command);
	if (spot === null || (spot.x === command.x && spot.y === command.y)) return null;
	return spot;
}

function toResult(id: number, outcome: ReturnType<Simulation["preview"]>): ResultMessage {
	if (isFailure(outcome)) {
		return {
			type: "result",
			id,
			ok: false,
			error: {
				code: outcome.error.code,
				reason: outcome.error.reason,
				...(outcome.error.detail === undefined ? {} : { detail: outcome.error.detail }),
			},
			...(outcome.error.reservoir === undefined ? {} : { reservoir: outcome.error.reservoir }),
			...(outcome.error.shape === undefined ? {} : { shape: outcome.error.shape }),
		};
	}
	let {
		cost,
		tiles,
		bill,
		rightOfWay,
		reservoir,
		connection,
		trunk,
		busLine,
		refund,
		shape,
		warnings,
	} = outcome.data;
	return {
		type: "result",
		id,
		ok: true,
		cost,
		tiles,
		...(refund === undefined ? {} : { refund }),
		...(bill === undefined ? {} : { bill }),
		...(rightOfWay === undefined ? {} : { rightOfWay }),
		...(reservoir === undefined ? {} : { reservoir }),
		...(connection === undefined ? {} : { connection }),
		...(trunk === undefined ? {} : { trunk }),
		...(busLine === undefined ? {} : { busLine }),
		...(shape === undefined ? {} : { shape }),
		...(warnings === undefined ? {} : { warnings }),
	};
}

/** A thrown value as text a bug report can carry: its name, message and the stack's first lines. */
function describeError(error: unknown): string {
	if (!(error instanceof Error)) return String(error);
	let stack = (error.stack ?? "").split("\n").slice(1, 6).join("\n");
	return stack === ""
		? `${error.name}: ${error.message}`
		: `${error.name}: ${error.message}\n${stack}`;
}

/**
 * A new game's config with the map its settings ask for, unless it names its own size; a game
 * without settings gets the default map.
 */
function sized(config: Partial<WorldConfig>): Partial<WorldConfig> {
	if (config.width !== undefined || config.height !== undefined) return config;
	let size = MAP_SIZES[(config.settings ?? DEFAULT_SETTINGS).mapSize];
	return { ...config, ...size };
}

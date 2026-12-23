/**
 * The simulation engine: a world, the systems that evolve it in a fixed order, the event queue,
 * and the command interface every government (the player's or a simulated one) changes it
 * through. It touches no DOM, Remix or browser API, so it runs the same in a Web Worker and Bun.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { ContentSet } from "~/app/services/content/load";

import type { BusLinePreview } from "./bus-riders";
import type { WorldChange } from "./changes";
import type {
	Command,
	CommandPlan,
	CommandRejected,
	ConnectionOffer,
	ShapeSummary,
	TrunkMain,
} from "./commands";
import type { DiagnosticsSummary } from "./diagnostics";
import type { Point } from "./geometry";
import type { Message } from "./messages";
import type { ReservoirSummary } from "./reservoirs";
import type { Scenario } from "./scenario";
import type {
	AnswerFrom,
	Owner,
	OwnerName,
	Owners,
	Phase,
	RequestTo,
	System,
	SystemContext,
} from "./system";
import type { SavedWorldState, ScheduledEvent, WorldConfig, WorldState } from "./types";

import { executeCommand, planCommand } from "./commands";
import { condition } from "./condition";
import { construction } from "./construction";
import { explain } from "./diagnostics";
import { noteOpening } from "./governance";
import { land } from "./land";
import { warmLandValue } from "./land-value";
import { submitCommand } from "./legislature";
import { warmNeighbourhoods } from "./neighbourhoods";
import { pollutionOf, turnAir } from "./pollution";
import { population } from "./population";
import { providers } from "./providers";
import { PHASES } from "./system";
import { census } from "./systems/census";
import { climate } from "./systems/climate";
import { demographics } from "./systems/demographics";
import { development } from "./systems/development";
import { economy } from "./systems/economy";
import { education } from "./systems/education";
import { environment } from "./systems/environment";
import { extraction } from "./systems/extraction";
import { fuel } from "./systems/fuel";
import { governance } from "./systems/governance";
import { hazards, warmHazards } from "./systems/hazards";
import { healthcare } from "./systems/healthcare";
import { higherEducation } from "./systems/higher-education";
import { history } from "./systems/history";
import { hydrology } from "./systems/hydrology";
import { leasing } from "./systems/leasing";
import { legislature } from "./systems/legislature";
import { litter } from "./systems/litter";
import { migration } from "./systems/migration";
import { neighbourhoods } from "./systems/neighbourhoods";
import { opinion } from "./systems/opinion";
import { publicFinance } from "./systems/public-finance";
import { region } from "./systems/region";
import { reliability } from "./systems/reliability";
import { renewal } from "./systems/renewal";
import { sanitation } from "./systems/sanitation";
import { traffic } from "./systems/traffic";
import { transit } from "./systems/transit";
import { travel } from "./systems/travel";
import { utilities, warmUtilities } from "./systems/utilities";
import { waste } from "./systems/waste";
import { DEFAULT_CONFIG, World } from "./world";
import { warmTravel } from "./zones";

/**
 * Every system, in execution order within each phase. Migration and demographics declare
 * population changes first; utilities solves the networks and the census counts homes and jobs
 * for the people who exist; the economy settles on that occupancy, developers respond to the
 * settled month, and the history records it.
 */
export const SYSTEMS: ReadonlyArray<System> = [
	climate,
	fuel,
	hazards,
	hydrology,
	travel,
	utilities,
	migration,
	demographics,
	census,
	transit,
	traffic,
	education,
	higherEducation,
	healthcare,
	development,
	waste,
	region,
	publicFinance,
	economy,
	opinion,
	extraction,
	environment,
	sanitation,
	litter,
	neighbourhoods,
	legislature,
	governance,
	leasing,
	reliability,
	renewal,
	history,
];

/** An owner seen without its request and answer types, as the engine routes to it. */
type AnyOwner = Owner<unknown, unknown>;

/** Every owner systems post requests to. */
export const OWNERS: Owners = { condition, construction, land, population, providers };

/** What an accepted command did. */
export interface CommandReceipt {
	cost: number;
	tiles: Point[];
	/** The part of `cost` paid for crossing land outside the actor's jurisdiction. */
	rightOfWay?: number;
	/** Whole centavos paid back to the actor, as for the buses sold when a line shrinks or stops. */
	refund?: number;
	/** The bill the command became, when it waits for a chamber's vote. */
	bill?: string;
	/** For a reservoir, what it holds and releases and everything it drowns. */
	reservoir?: ReservoirSummary;
	/** For a source no line of the city's reaches, the lines that would join it. */
	connection?: ConnectionOffer;
	/** For a reception station, its trunk main from the map's edge. */
	trunk?: TrunkMain;
	/** For shaping ground, the slope round the area, what holds tiles and the earth moved. */
	shape?: ShapeSummary;
	/** For a bus line drawn or changed, what it would run, cost and carry. */
	busLine?: BusLinePreview;
	/** For a canal, its level, mouths, the canals it joins, whether it fouls or salts, and its works. */
	canal?: CommandPlan["canal"];
	/** What the player should know before going ahead, which does not stop the command. */
	warnings?: Message[];
	/** For a sewage treatment work, the part of `cost` paid for the land it stands on. */
	land?: number;
}

/** Options for a new or restored simulation. */
export interface SimulationOptions {
	/**
	 * Whether to keep incremental changes for `takeChanges`. A renderer needs them; a headless
	 * run that only reads the state at the end leaves them off.
	 * @default true
	 */
	trackChanges?: boolean;
	/**
	 * Called around every phase handler the engine runs and every request an owner resolves,
	 * which `run` performs; a profiler or a test that checks who wrote what observes through it.
	 */
	around?: (actor: System | AnyOwner, phase: Phase | "request", run: () => void) => void;
	/**
	 * Whether `restore` builds the caches the first tick reads before it returns. A host that
	 * shows the city first passes false and calls `warm` before the clock runs; play is identical.
	 * @default true
	 */
	warm?: boolean;
}

/**
 * A running simulation. Time moves only when `step` or `advance` is called, so the caller owns
 * pacing: a Web Worker steps on a timer, a test or a policy comparison steps as fast as it can.
 */
export class Simulation {
	#world: World;
	#around: SimulationOptions["around"];

	private constructor(world: World, options: SimulationOptions) {
		this.#world = world;
		this.#around = options.around;
		world.changes.enabled = options.trackChanges ?? true;
	}

	/**
	 * Founds a new world from `config`, filling every setting it leaves out with the defaults. The
	 * world plays by `content`, the core content unless given, for its whole life.
	 */
	static create(
		config: Partial<WorldConfig> = {},
		options: SimulationOptions & { scenario?: Scenario; content?: ContentSet } = {},
	): Simulation {
		let merged = { ...DEFAULT_CONFIG, ...config };
		return new Simulation(World.create(merged, options.scenario, options.content), options);
	}

	/**
	 * Resumes a saved world exactly where it was saved, by default with the caches its first tick
	 * reads already built (see `warm`), so that tick costs what any other does.
	 */
	static restore(state: SavedWorldState, options: SimulationOptions = {}): Simulation {
		let simulation = new Simulation(World.fromJSON(state), options);
		if (options.warm ?? true) simulation.warm();
		return simulation;
	}

	/**
	 * Builds the caches a restored world's first tick reads: travel times, utility graphs,
	 * hazards, neighbourhoods, air and land values. Each is built on first read anyway, so calling
	 * this only moves the cost; calling it again costs nothing.
	 */
	warm() {
		let world = this.#world;
		warmTravel(world);
		warmUtilities(world);
		warmHazards(world);
		warmNeighbourhoods(world);
		pollutionOf(world);
		turnAir(world);
		warmLandValue(world);
	}

	/** Minutes since the founding. */
	get time(): number {
		return this.#world.data.time;
	}

	/** The government the player acts as. */
	get player(): string {
		return this.#world.data.player.government;
	}

	/** The live world, for reading; change it only through commands. */
	get world(): World {
		return this.#world;
	}

	/**
	 * Each system's latest record of what it measured and decided, deep-copied, with short
	 * catalogue messages a page writes for the player. Reading them never changes the simulation.
	 */
	diagnostics(): DiagnosticsSummary {
		let records = structuredClone(this.#world.diagnostics);
		return { ...records, messages: explain(records) };
	}

	/** A deep copy of the whole state, safe to post to another thread or write to disk. */
	snapshot(): WorldState {
		return this.#world.toJSON();
	}

	/** Validates a command without applying it, for previews and highlighting. */
	preview(command: Command): Result<CommandReceipt, CommandRejected> {
		let planned = planCommand(this.#world, command);
		if (isFailure(planned)) return planned;
		return success(receiptOf(planned.data));
	}

	/**
	 * The player's command: sent to the actor's chamber as a bill when the game votes it, applied
	 * at once otherwise. A rejection changes nothing.
	 */
	submit(command: Command): Result<CommandReceipt, CommandRejected> {
		return submitCommand(this.#world, command);
	}

	/** Validates and applies a command at the current minute; a rejection changes nothing. */
	execute(command: Command): Result<CommandReceipt, CommandRejected> {
		let executed = executeCommand(this.#world, command);
		if (isFailure(executed)) return executed;
		return success(receiptOf(executed.data));
	}

	/**
	 * Advances one tick: moves the clock, runs every event now due, then each phase in turn, and
	 * within a phase every system whose interval divides the new minute, in `SYSTEMS` order.
	 */
	step() {
		let world = this.#world;
		world.data.time += world.data.config.minutesPerTick;
		for (let event of world.takeDueEvents(world.data.time)) handleEvent(world, event);
		let due = SYSTEMS.filter((system) => world.data.time % system.interval === 0);
		let context = this.#context();
		for (let phase of PHASES) {
			for (let system of due) {
				let handler = system.phases[phase];
				if (handler === undefined) continue;
				let run = () => handler(context);
				if (this.#around === undefined) run();
				else this.#around(system, phase, run);
			}
		}
		let ran = due.length > 0;
		world.changes.push({ type: "time", time: world.data.time });
		if (ran && world.changes.enabled) {
			world.changes.push({ type: "stats", stats: structuredClone(world.data.stats) });
		}
	}

	/**
	 * Runs every system's allocate phase once at the current minute, leaving the clock where it
	 * is, so service, occupancy and employment agree with a city built outside the tick.
	 */
	settle() {
		let context = this.#context();
		for (let system of SYSTEMS) {
			let handler = system.phases.allocate;
			if (handler === undefined) continue;
			let run = () => handler(context);
			if (this.#around === undefined) run();
			else this.#around(system, "allocate", run);
		}
		if (this.#world.changes.enabled) {
			this.#world.changes.push({ type: "stats", stats: structuredClone(this.#world.data.stats) });
		}
	}

	/** The context phase handlers run with, routing each request to its owner. */
	#context(): SystemContext {
		let world = this.#world;
		let around = this.#around;
		return {
			world,
			request<Name extends OwnerName>(name: Name, request: RequestTo<Name>): AnswerFrom<Name> {
				let owner = OWNERS[name] as AnyOwner;
				let answer: unknown;
				let run = () => {
					answer = owner.resolve(world, request);
				};
				if (around === undefined) run();
				else around(owner, "request", run);
				return answer as AnswerFrom<Name>;
			},
		};
	}

	/** Advances `ticks` ticks. */
	advance(ticks: number) {
		for (let tick = 0; tick < ticks; tick++) this.step();
	}

	/** Advances until the clock reaches `minutes`, a no-op when it already has. */
	advanceTo(minutes: number) {
		while (this.#world.data.time < minutes) this.step();
	}

	/** The changes since the last call, in the order they happened. */
	takeChanges(): WorldChange[] {
		return this.#world.changes.flush();
	}
}

/** Runs one scheduled event. */
function handleEvent(world: World, event: ScheduledEvent) {
	let building = world.data.buildings[event.building];
	if (building === undefined) return;
	if (event.type === "expansion-complete") {
		if (building.expanding === undefined) return;
		building.type = building.expanding;
		delete building.expanding;
		delete building.completesAt;
		world.touchBuilding(building);
		return;
	}
	let expected = event.type === "renovation-complete" ? "renovating" : "construction";
	if (building.status !== expected) return;
	building.status = "operating";
	delete building.completesAt;
	world.touchBuilding(building);
	if (event.type === "construction-complete") noteOpening(world, building);
}

/** What a planned command reports: its cost, its tiles and any right of way within the cost. */
function receiptOf(plan: CommandPlan): CommandReceipt {
	let {
		cost,
		tiles,
		rightOfWay,
		reservoir,
		connection,
		trunk,
		shape,
		busLine,
		canal,
		warnings,
		refund,
		land,
	} = plan;
	return {
		cost,
		tiles,
		...(refund === undefined ? {} : { refund }),
		...(rightOfWay === undefined ? {} : { rightOfWay }),
		...(reservoir === undefined ? {} : { reservoir }),
		...(connection === undefined ? {} : { connection }),
		...(trunk === undefined ? {} : { trunk }),
		...(shape === undefined ? {} : { shape }),
		...(busLine === undefined ? {} : { busLine }),
		...(canal === undefined ? {} : { canal }),
		...(warnings === undefined ? {} : { warnings }),
		...(land === undefined ? {} : { land }),
	};
}

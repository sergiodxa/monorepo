/**
 * A simulation a test can set up by hand: it digs a plan drawn with letters, lets in the people a test
 * wants to watch and plays until something happens. The rules it plays are the real ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Recruit } from "~/app/services/game/arrivals";
import type { State } from "~/app/services/game/state";
import type {
	ClassId,
	GameEvent,
	Order,
	PieceId,
	SpeciesId,
	Tile,
} from "~/app/services/game/types";

import { enter } from "~/app/services/game/arrivals";
import { refreshFloor } from "~/app/services/game/floor";
import { Simulation } from "~/app/services/game/simulation";
import { STEPS_PER_SECOND } from "~/app/services/game/types";

/** What each letter of a plan builds. A dot is a dug tile, and anything else is rock. */
const LETTERS: Readonly<Record<string, PieceId>> = {
	C: "chest",
	N: "nest",
	"^": "spikes",
	"~": "sticky",
};

/** The monster each letter of a plan summons. */
const MONSTERS: Readonly<Record<string, SpeciesId>> = { g: "goblin", s: "skeleton", t: "troll" };

/** A simulation with its memory in sight. */
export class Lab extends Simulation {
	/** Everything the rules remember. */
	get inside(): State {
		return this.state;
	}

	/** The tile at a place. */
	tile(x: number, y: number): Tile {
		let tile = this.world.tiles[y * this.world.width + x];
		if (!tile) throw new Error(`There is no tile at ${x}, ${y}`);
		return tile;
	}

	/** Follows an order that a test takes for granted. */
	must(order: Order): void {
		let refusal = this.order(order);
		if (refusal) throw new Error(`${JSON.stringify(order)} was refused: ${refusal}`);
	}

	/**
	 * Builds a plan whose first line is the row `top`, from the left edge. The way to the core stays quiet:
	 * nobody comes until a test lets them in.
	 */
	draw(top: number, plan: readonly string[]): void {
		let found: Array<[string, number, number]> = [];
		for (let [row, line] of plan.entries()) {
			for (let [x, letter] of line.split("").entries()) {
				if (letter === " " || letter === "#") continue;
				this.tile(x, top + row).ground = "floor";
				found.push([letter, x, top + row]);
			}
		}
		refreshFloor(this.state);
		let kept = this.state.world.ether;
		this.state.world.ether = this.state.world.capacity;
		for (let [letter, x, y] of found) {
			let piece = LETTERS[letter];
			let species = MONSTERS[letter];
			if (piece) this.must({ do: "place", piece, x, y });
			if (species) {
				this.state.world.ether = this.state.world.capacity;
				this.must({ do: "summon", species, x, y });
			}
		}
		this.state.world.ether = kept;
		this.quiet();
	}

	/** Keeps anybody else from coming. */
	quiet(): void {
		this.state.threshold = Number.POSITIVE_INFINITY;
	}

	/** Lets a group in now. */
	let(...party: Array<ClassId | (Partial<Recruit> & { class: ClassId })>): void {
		let recruits = party.map((one, index): Recruit => {
			let given = typeof one === "string" ? { class: one } : one;
			return { name: `Guest ${index + 1}`, level: 1, kills: 0, escapes: 0, ...given };
		});
		enter(this.state, recruits);
	}

	/** Leaves everybody inside about to die, and too bold to run from it. */
	doom(): void {
		for (let band of this.state.world.groups) band.nerve = 0;
		for (let visitor of this.state.world.adventurers) visitor.health = 1;
	}

	/** Plays some seconds and answers what happened in them. */
	play(seconds: number): GameEvent[] {
		for (let step = 0; step < seconds * STEPS_PER_SECOND; step++) this.step();
		return this.takeEvents();
	}

	/** Plays until something is true, and says how many seconds it took. It fails after a limit. */
	until(isDone: () => boolean, limit = 120): number {
		for (let step = 0; step < limit * STEPS_PER_SECOND; step++) {
			if (isDone()) return step / STEPS_PER_SECOND;
			this.step();
		}
		throw new Error(`It did not happen in ${limit} seconds`);
	}

	/** Plays until an event of a type happens, and answers it. */
	next<T extends GameEvent["type"]>(type: T, limit = 120): Extract<GameEvent, { type: T }> {
		for (let step = 0; step < limit * STEPS_PER_SECOND; step++) {
			this.step();
			let found = this.takeEvents().find((event) => event.type === type);
			if (found) return found as Extract<GameEvent, { type: T }>;
		}
		throw new Error(`No ${type} in ${limit} seconds`);
	}
}

/** The corridor from the entrance to the core, as one line of a plan. */
export const CORRIDOR = "...................";

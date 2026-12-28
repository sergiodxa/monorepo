/**
 * Counts what a trip with company was like: who hurt the foes, what the openings were used for, who knelt and
 * how it ended. It only looks at the game from outside, so counting never changes how it goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../services/game/engine";
import type { RequestKind } from "../services/game/requests/state";
import type { Foe, GameEvent } from "../services/game/types";

import { FIXED_STEP } from "../services/game/balance";
import { companionsOf } from "../services/game/companions/company";
import { isFighting } from "../services/game/companions/fight";
import { isAwake, isBeaten } from "../services/game/foes/state";

/** What happened with company on a floor. The harm is in the life of the foes. */
export interface TeamRecord {
	/** Seconds of fight, and those of every companion on their feet added up. */
	fight: number;
	beside: number;
	/** Seconds with foes awake in which the companions only defended, though the character had struck. */
	idle: number;
	/** The harm by who did it; `team` is the part of the character's own done with team blows. */
	hero: number;
	allies: number;
	mates: number;
	team: number;
	/** The foes finished, by the character with their allies, and by the companions. */
	beaten: number;
	beatenByMates: number;
	/** The openings companions made, and the ones the character used. */
	openings: number;
	blows: number;
	/** The companions who came in, knelt, were helped up, and went home hurt. */
	joined: number;
	knelt: number;
	helped: number;
	hurt: number;
}

/** How a request ended. */
export interface RequestRecord {
	kind: RequestKind;
	end: "paid" | "hurt" | "returned" | "fell";
	pay: number;
	floor: number;
	/** The deepest floor reached before the trip it ended on. */
	reach: number;
}

/** A floor with nothing counted yet. */
export function noTeam(): TeamRecord {
	return {
		fight: 0,
		beside: 0,
		idle: 0,
		hero: 0,
		allies: 0,
		mates: 0,
		team: 0,
		beaten: 0,
		beatenByMates: 0,
		openings: 0,
		blows: 0,
		joined: 0,
		knelt: 0,
		helped: 0,
		hurt: 0,
	};
}

/** The events of a hit that took life. */
const HITS: ReadonlySet<GameEvent["kind"]> = new Set(["hit", "stopped"] as const);

/** How far from where it was hit a foe can be by the end of the step, in pixels. */
const NEAR = 14;

/** Looks at a game step by step. */
export class TeamLog {
	#lives = new Map<Foe, number>();
	#events: GameEvent[] = [];

	/** Remembers the foes as they are before a step. */
	begin({ place, room }: Game): void {
		this.#lives.clear();
		this.#events = [];
		if (place !== "floor") return;
		for (let foe of room.foes) if (!isBeaten(foe)) this.#lives.set(foe, foe.life);
	}

	/** Hears something that happened during the step. */
	hear(event: GameEvent): void {
		this.#events.push(event);
	}

	/** Adds what the step did to a record. */
	end(game: Game, record: TeamRecord): void {
		for (let { kind, parting, who } of this.#events) {
			if (who?.startsWith("neighbor")) continue;
			if (kind === "opened-foe") record.openings++;
			if (kind === "team-blow") record.blows++;
			if (kind === "companion-joined") record.joined++;
			if (kind === "knelt") record.knelt++;
			if (kind === "helped-up") record.helped++;
			if (kind === "companion-left" && parting === "hurt") record.hurt++;
		}
		let isTense = game.room.foes.some((foe) => isAwake(foe) && !isBeaten(foe));
		let isFight = isFighting(game) && isTense;
		if (isTense && !isFight && game.struckIn === game.room) record.idle += FIXED_STEP;
		if (isFight) {
			record.fight += FIXED_STEP;
			let up = companionsOf(game).filter(({ action }) => action.kind !== "kneel").length;
			record.beside += FIXED_STEP * up;
		}
		for (let [foe, before] of this.#lives) {
			let harm = before - Math.max(0, foe.life);
			if (harm > 1e-6) this.#blame(foe, harm, record);
		}
	}

	/** Gives the harm a foe took to whoever did it. */
	#blame(foe: Foe, harm: number, record: TeamRecord): void {
		let isAt = ({ x, y }: GameEvent) => Math.hypot(x - foe.x, y - foe.y) < NEAR;
		let hit = this.#events.find((one) => HITS.has(one.kind) && isAt(one));
		let isMate = hit === undefined ? foe.mind?.isAiledByMate === true : hit.who !== undefined;
		if (foe.life <= 0) record[isMate ? "beatenByMates" : "beaten"]++;
		if (isMate) {
			record.mates += harm;
			return;
		}
		record[hit?.ally === undefined ? "hero" : "allies"] += harm;
		if (this.#events.some((one) => one.kind === "team-blow" && isAt(one))) record.team += harm;
	}
}

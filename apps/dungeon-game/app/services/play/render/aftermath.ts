/**
 * What a frame remembers of the ones before it: the foes that have just fallen, the blows that have just
 * landed and the bursts of magic. The rules let go of all three at once, and the eye needs a moment more.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Mark } from "~/app/services/game/foes/mind";
import type { SpellEvent } from "~/app/services/game/magic/field";
import type { SpellId } from "~/app/services/game/magic/spells";
import type { Foe, GameEvent, Room, Vector } from "~/app/services/game/types";

import { ALLIES, ALLY_EFFECTS } from "~/app/services/game/allies/balance";
import { HEALING } from "~/app/services/game/magic/branches/light/balance";
import { BLOW_RADIUS } from "~/resources/art/spells/blows";
import { EFFECTS } from "~/resources/art/studio/effects";

import type { Scene } from "./scene";

/**
 * The seconds a body stays on the floor, the last ones while it fades, and the ones a body that had got up
 * takes to fall, since the room draws it lying from then on.
 */
export const BODY = { stays: 1.1, fades: 0.4, falls: 0.35 } as const;

/** The seconds a line of lightning lasts. */
export const LINE_TIME = 0.15;

/** An effect that plays once where something happened. */
export interface Burst extends Vector {
	name: string;
	since: number;
	size: number;
}

/** A line of lightning between two places. */
export interface Line {
	from: Vector;
	to: Vector;
	since: number;
}

/** What is left of what happened in a room. */
export interface Aftermath {
	bodies: { foe: Foe; since: number }[];
	bursts: Burst[];
	lines: Line[];
}

/** The same, with what tells one frame from the next. */
interface Memory extends Aftermath {
	room: Room | null;
	foes: ReadonlyArray<Foe>;
	marks: Set<Mark>;
	/** What magic has told since the last frame, which has no moment of its own yet. */
	told: SpellEvent[];
	/** What the allies did since the last frame. */
	acts: GameEvent[];
}

const MEMORIES = new WeakMap<Game, Memory>();

/** What is remembered of a playthrough. */
function memoryOf(game: Game): Memory {
	let memory = MEMORIES.get(game) ?? {
		room: null,
		foes: [],
		marks: new Set<Mark>(),
		told: [],
		acts: [],
		bodies: [],
		bursts: [],
		lines: [],
	};
	MEMORIES.set(game, memory);
	return memory;
}

/** Keeps what magic told the page in the last steps, for the next frame to show. */
export function noteSpells(game: Game, events: ReadonlyArray<SpellEvent>): void {
	memoryOf(game).told.push(...events);
}

/** The radius from which the burst of a spell has a larger drawing. */
const WIDE: Readonly<Partial<Record<SpellId, number>>> = {
	"ice-prison": 20,
	healing: (HEALING.radius + HEALING.wider) / 2,
};

/** Keeps what the allies did in the last steps, for the next frame to show. */
export function noteAllies(game: Game, events: ReadonlyArray<GameEvent>): void {
	memoryOf(game).acts.push(...events.filter(({ ally }) => ally !== undefined));
}

/** The effect that plays for something an ally did, if it has one. */
function actOf({ ally, kind, radius = 0, x, y }: GameEvent, since: number): Burst | null {
	let { spell } = ALLIES[ally!];
	let play = (part: string, size = 1): Burst => ({ name: `${spell}/${part}`, x, y, since, size });
	if (kind === "ally-rose" || kind === "ally-back") return play("rise");
	if (kind === "ally-fell" || kind === "ally-left") return play("falls");
	if (kind === "ally-dart") return play(radius > 0 ? "explosion" : "impact");
	if (kind !== "ally-slam") return null;
	return radius > ALLY_EFFECTS.ground ? play("explosion") : play("slam");
}

/** The effect that plays for something magic told, if it has one. */
function burstOf({ kind, radius, spell, x, y }: SpellEvent, since: number): Burst | null {
	let play = (part: string): Burst | null => {
		let name = `${spell}/${part}`;
		return EFFECTS.has(name) ? { name, x, y, since, size: 1 } : null;
	};
	if (kind === "impact") return play("impact");
	if (kind === "mended") return play("mended");
	if (kind === "frozen") return { name: "shard/impact", x, y, since, size: 1.4 };
	if (kind !== "explosion") return null;
	if (spell === "fireball" || spell === "rock") return play("explosion");
	let isWide = (radius ?? 0) > (WIDE[spell] ?? Infinity);
	return isWide ? play("explosion") : play("impact");
}

/** Shows what magic told: its bursts, each bolt of a storm as it lands, and the lines of lightning. */
function show(memory: Memory, time: number): void {
	for (let event of memory.told) {
		if (event.kind === "explosion" && event.spell === "storm") {
			memory.bursts.push({ name: "storm/flight", x: event.x, y: event.y, since: time, size: 1 });
		}
		if (event.kind === "explosion" && event.spell === "eclipse") {
			for (let { x, y } of memory.foes) {
				memory.bursts.push({ name: "eclipse/impact", x, y, since: time, size: 1 });
			}
			continue;
		}
		let burst = burstOf(event, time);
		if (burst !== null) memory.bursts.push(burst);
		if (event.kind !== "bolt" || event.to === undefined) continue;
		memory.lines.push({ from: { x: event.x, y: event.y }, to: event.to, since: time });
		let size = 1;
		memory.bursts.push({ name: "chain-lightning/impact", ...event.to, since: time, size });
	}
	memory.told = [];
	for (let event of memory.acts) {
		let burst = actOf(event, time);
		if (burst !== null) memory.bursts.push(burst);
	}
	memory.acts = [];
}

/** Whether an effect that started at a moment is still playing. */
function isPlaying({ name, since }: Burst, time: number): boolean {
	let { frames, rate } = EFFECTS.get(name)!;
	return time - since < frames / rate;
}

/**
 * Compares the room with the frame before and answers what is left of what happened: a foe gone without
 * life fell, one still alive got away, and a mark that reached its moment landed. Another room starts with nothing.
 */
export function aftermathOf({ game, time }: Pick<Scene, "game" | "time">): Aftermath {
	let memory = memoryOf(game);
	let { room } = game;
	if (memory.room !== room) {
		Object.assign(memory, { room, foes: [], bodies: [], bursts: [], lines: [] });
		memory.marks.clear();
	}
	for (let foe of memory.foes) {
		if (!room.foes.includes(foe) && foe.life <= 0) memory.bodies.push({ foe, since: time });
	}
	memory.foes = [...room.foes];
	let marks = new Set([
		...room.foes.flatMap(({ mind }) => mind?.marks ?? []),
		...(room.bursts ?? []),
	]);
	for (let mark of new Set([...memory.marks, ...marks])) {
		let isNew = mark.time < mark.lands || memory.marks.has(mark);
		if (!isNew) continue;
		if (mark.time < mark.lands) {
			if (marks.has(mark)) memory.marks.add(mark);
			else memory.marks.delete(mark);
			continue;
		}
		memory.marks.delete(mark);
		let { kind, radius, x, y } = mark;
		memory.bursts.push({ name: `blow/${kind}`, x, y, since: time, size: radius / BLOW_RADIUS });
	}
	show(memory, time);
	memory.bodies = memory.bodies.filter(
		({ foe, since }) => time - since < (foe.risen === undefined ? BODY.stays : BODY.falls),
	);
	memory.bursts = memory.bursts.filter((burst) => isPlaying(burst, time));
	memory.lines = memory.lines.filter(({ since }) => time - since < LINE_TIME);
	return memory;
}

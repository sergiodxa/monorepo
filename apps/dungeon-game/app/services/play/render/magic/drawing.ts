/**
 * What a branch of magic says of how a room draws its spells, with the ways of drawing that several of them
 * share.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Branches } from "~/app/services/game/magic/branches/index";
import type { SpellEvent, SpellFall, SpellZone } from "~/app/services/game/magic/field";
import type { SpellElement } from "~/app/services/game/magic/spells";
import type { Vector } from "~/app/services/game/types";

import type { Brush, Scene, Standing } from "../scene";
import type { EffectPlay } from "../studio";

import { FLOOR } from "../marks";
import { drawEffectAt } from "../studio";

/** The seconds a place takes to fade at its end. */
export const FADES = 0.4;

/** What gives light, which the dark opens for. */
export interface SpellLight extends Vector {
	glow: SpellElement;
	/** A share of the size of the light of a fire. */
	size: number;
}

/** How a kind of place is drawn. */
export interface ZoneDrawing {
	/** What it puts in the room. */
	draw: (brush: Brush, zone: SpellZone) => Standing[];
	/** Its light, for one that does not simply shine from its middle. */
	light?: (zone: SpellZone) => Omit<SpellLight, "glow">;
}

/** How something about to land is drawn. */
export interface FallDrawing {
	/** The sign on the floor, and what comes down on it. */
	draw: (brush: Brush, fall: SpellFall) => Standing[];
	/** Its light, for one that does not shine from where it lands. */
	light?: (fall: SpellFall) => Omit<SpellLight, "glow">;
}

/** An effect that plays once where something happened. */
export interface Burst extends Vector {
	name: string;
	size: number;
}

/** How a branch draws what its spells do in a room. */
export interface BranchDrawing<Id extends keyof Branches> {
	zones: Readonly<Record<Branches[Id]["zones"][number], ZoneDrawing>>;
	falls: Readonly<Record<Branches[Id]["falls"][number], FallDrawing>>;
	/** What an explosion of a spell shows, for the ones that show more than their impact. */
	explosions?: Readonly<
		Partial<
			Record<
				keyof Branches[Id]["spells"],
				(event: SpellEvent, foes: ReadonlyArray<Vector>) => Burst[]
			>
		>
	>;
	/** The bursts that take their turn among what stands, by name, and whether they lie on the floor. */
	standing?: Readonly<Record<string, "floor" | "standing">>;
	/** The bursts that shine as another branch, or not at all, by name. */
	shines?: Readonly<Record<string, SpellElement | null>>;
	/** What its spells leave on the character, which takes its turn among what stands, and the light of it. */
	carried?: {
		draw: (brush: Brush, scene: Scene) => Standing[];
		lights: (scene: Scene) => SpellLight[];
	};
	/** Darkens or colors the whole room, over everything that stands. */
	tint?: (brush: Brush, scene: Scene) => void;
	/** Draws what hangs over the whole room, on top of any tint. */
	over?: (brush: Brush, scene: Scene) => void;
}

/** How a round place is drawn: at each size it can have, and whether it lies on the floor or stands on it. */
interface Area {
	name: string;
	radius: number;
	/** Its drawing once it reaches further, for the ones that grow. */
	wide?: { name: string; radius: number };
	isFlat?: boolean;
}

/** How a zone looks now: it fades at its end. */
export function playOf({ length, time }: SpellZone): EffectPlay {
	return { time, opacity: Math.max(0, Math.min(1, (length - time) / FADES)) };
}

/** A round place drawn with the size that is closest to its own. */
export function areaOf({ isFlat = false, wide, ...area }: Area): ZoneDrawing {
	return {
		draw: (brush, zone) => {
			let { radius, x, y } = zone;
			let grown = wide ?? area;
			let look = radius > (area.radius + grown.radius) / 2 ? grown : area;
			let play = { ...playOf(zone), size: radius / look.radius };
			let draw = () => void drawEffectAt(brush, look.name, { x, y }, play);
			return [{ y: isFlat ? FLOOR : y + radius, draw }];
		},
	};
}

/** What a spell leaves on the floor, drawn for a radius. */
export function groundOf(name: string, radius: number): ZoneDrawing {
	return areaOf({ name, radius, isFlat: true });
}

/** The sign on the floor of something about to land, and nothing over it. */
export function signOf(name: string, light?: FallDrawing["light"]): FallDrawing {
	return {
		draw: (brush, { time, x, y }) => [
			{ y: FLOOR, draw: () => void drawEffectAt(brush, name, { x, y }, { time }) },
		],
		...(light === undefined ? {} : { light }),
	};
}

/** The effect of an event, at its place. */
export function burstAt(name: string, { x, y }: Vector, size = 1): Burst {
	return { name, x, y, size };
}

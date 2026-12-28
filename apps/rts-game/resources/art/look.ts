/**
 * How a pack says what something looks like. A look is a model of a few solids, a figure put together
 * from its clothes and weapons, or a machine on legs; the drawings are made from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InferOutput } from "remix/data-schema";

import * as s from "remix/data-schema";

/** Lets the keys that may be undefined be left out. */
type Loose<T> = T extends object
	? { [K in keyof T as undefined extends T[K] ? never : K]: T[K] } & {
			[K in keyof T as undefined extends T[K] ? K : never]?: T[K];
		}
	: T;

/** A color as CSS writes it, or `team` for the color of the side. */
const COLOR = s.string();

const FOUR = s.tuple([s.number(), s.number(), s.number(), s.number()]);
const FIVE = s.tuple([s.number(), s.number(), s.number(), s.number(), s.number()]);
const SIX = s.tuple([s.number(), s.number(), s.number(), s.number(), s.number(), s.number()]);
const SEVEN = s.tuple([
	s.number(),
	s.number(),
	s.number(),
	s.number(),
	s.number(),
	s.number(),
	s.number(),
]);

const CORNER = s.tuple([s.number(), s.number(), s.number()]);

const STRICT = { unknownKeys: "error" } as const;

/** What something is made of, which gives it its texture. */
const MATERIAL = s.enum_([
	"plain",
	"plaster",
	"wood",
	"planks",
	"stone",
	"rubble",
	"cobble",
	"tiles",
	"shingles",
	"thatch",
	"cloth",
	"wool",
	"mail",
	"stripes",
	"leather",
	"metal",
	"gold",
	"rock",
	"earth",
	"glass",
	"leaves",
	"glow",
]);

/** What every solid may say. */
const PAINT = { color: COLOR, material: s.optional(MATERIAL) };

/** Makes something round wider or narrower along x, y and z. */
const STRETCH = s.optional(s.tuple([s.number(), s.number(), s.number()]));

/**
 * One piece of a model, in tiles: x and y along the ground from the middle, z up. Each names its middle at
 * its lowest point and then its size, but a limb, which goes between two points with a radius.
 */
const SOLID = s.union([
	/** x, y, z, width, depth, height; `turn` in degrees. */
	s.object({ box: SIX, ...PAINT, turn: s.optional(s.number()) }, STRICT),
	/** x, y, z of its middle and its radius. */
	/** `leaf` covers it with leaves of that size, in tiles; `isJagged` breaks it into flat sides, as a rock. */
	s.object(
		{
			ball: FOUR,
			stretch: STRETCH,
			leaf: s.optional(s.number()),
			isJagged: s.optional(s.boolean()),
			...PAINT,
		},
		STRICT,
	),
	/** `end` is the radius of its second point, when it is another one. */
	s.object({ limb: SEVEN, end: s.optional(s.number()), ...PAINT }, STRICT),
	/** x, y, z, radius, height. */
	s.object({ cone: FIVE, ...PAINT }, STRICT),
	/** `end` is the radius at its top, when it is another one. */
	s.object({ tube: FIVE, end: s.optional(s.number()), stretch: STRETCH, ...PAINT }, STRICT),
	/** x, y, z, radius. */
	s.object({ dome: FOUR, stretch: STRETCH, ...PAINT }, STRICT),
	/**
	 * x, y, z, width, depth, height, with its ridge along an axis. `gable` is the color of the plaster at
	 * its ends; `hip` makes the ends slope too, that far from the edge.
	 */
	s.object(
		{
			roof: SIX,
			...PAINT,
			along: s.enum_(["x", "y"]),
			gable: s.optional(COLOR),
			hip: s.optional(s.number()),
		},
		STRICT,
	),
	s.object({ pyramid: SIX, ...PAINT }, STRICT),
	/** x, y, z of its middle and its radius, standing along x. It is a disc without `spokes`. */
	s.object({ wheel: FOUR, spokes: s.optional(s.number()), ...PAINT }, STRICT),
	/**
	 * x, y, z of its middle, and its rings from the lowest: how high each is and its radius. `folds` is how
	 * many it falls in, `lean` how far it goes along x for each tile up, and `arc` the middle and half of
	 * the degrees it covers when it is open.
	 */
	s.object(
		{
			drape: s.tuple([s.number(), s.number(), s.number()]),
			rings: s.array(s.tuple([s.number(), s.number()])),
			folds: s.optional(s.number()),
			lean: s.optional(s.number()),
			arc: s.optional(s.tuple([s.number(), s.number()])),
			stretch: STRETCH,
			...PAINT,
		},
		STRICT,
	),
	/**
	 * The side of a ship around x, y, z. Each rib says how far along it is, half its width, and where it
	 * starts and ends going up, from the stern to the bow. `flare` is how wide it is at its foot, from 0
	 * to 1, and `deck` how far below its edge there is a floor.
	 */
	s.object(
		{
			hull: s.tuple([s.number(), s.number(), s.number()]),
			ribs: s.array(FOUR),
			flare: s.optional(s.number()),
			deck: s.optional(s.number()),
			...PAINT,
		},
		STRICT,
	),
	/** Cloth held by four corners, that the wind blows out by `belly`. Three corners when two are one. */
	s.object(
		{
			sail: s.tuple([CORNER, CORNER, CORNER, CORNER]),
			belly: s.optional(s.number()),
			...PAINT,
		},
		STRICT,
	),
	/** x, y, width, depth of ground that melts into the map at its edges. */
	s.object({ patch: FOUR, ...PAINT }, STRICT),
]);

const MODEL = s.object(
	{
		solids: s.array(SOLID),
		/** The same at the moment it strikes, when its parts move. */
		strikes: s.optional(s.array(SOLID)),
		/** Whether it is drawn facing every way, as what moves is. Models face +x. */
		turns: s.optional(s.boolean()),
		/** Whether it jumps back when it shoots. */
		recoils: s.optional(s.boolean()),
		/** How high it floats, in tiles. */
		hover: s.optional(s.number()),
		/** Whether it is ground others walk over. */
		isFlat: s.optional(s.boolean()),
	},
	STRICT,
);

const FIGURE = s.object(
	{
		/** The tunic. */
		cloth: COLOR,
		/** The sleeves, when they are not of the tunic. */
		shirt: s.optional(COLOR),
		legs: COLOR,
		hair: s.optional(COLOR),
		skin: s.optional(COLOR),
		/** Real proportions, or broader ones that read better from afar. */
		build: s.optional(s.enum_(["natural", "sturdy"])),
		apron: s.optional(COLOR),
		beard: s.optional(COLOR),
		/** The band along its hem, and the ring of its shield. */
		trim: s.optional(COLOR),
		/** Plate over its chest, its shoulders and its shins. */
		plate: s.optional(COLOR),
		/** The feathers on its helmet. */
		plume: s.optional(COLOR),
		/** Arrows on its back. */
		hasQuiver: s.optional(s.boolean()),
		/** Whether it wears mail under its cloth. */
		hasMail: s.optional(s.boolean()),
		head: s.enum_([
			"bare",
			"cap",
			"straw",
			"crown",
			"turban",
			"brim",
			"hood",
			"nasal",
			"helm",
			"horns",
			"visor",
			"robot",
		]),
		/** The color of the headgear, or of the hair. */
		headColor: COLOR,
		held: s.enum_([
			"none",
			"tool",
			"sword",
			"greatsword",
			"spear",
			"pike",
			"halberd",
			"lance",
			"axe",
			"staff",
			"bow",
			"crossbow",
			"gun",
			"keg",
			"rifle",
			"launcher",
			"blade",
		]),
		shield: s.optional(COLOR),
		cape: s.optional(COLOR),
		/** What it carries on its back. */
		pack: s.optional(COLOR),
		isRobed: s.optional(s.boolean()),
		mount: s.optional(
			s.object(
				{
					kind: s.enum_(["horse", "camel", "elephant", "hover"]),
					color: COLOR,
					/** The saddle cloth, or the whole cover of a horse when it is barded. */
					cloth: s.optional(COLOR),
					mane: s.optional(COLOR),
					isBarded: s.optional(s.boolean()),
					/** What it pulls, from the ground behind it. */
					tow: s.optional(s.array(SOLID)),
				},
				STRICT,
			),
		),
	},
	STRICT,
);

const WALKER = s.object(
	{
		legs: s.number(),
		/** From the ground to the hips, where the solids start. */
		height: s.number(),
		/** From the middle to each leg. */
		spread: s.number(),
		/** The color of the legs. */
		color: COLOR,
		solids: s.array(SOLID),
	},
	STRICT,
);

/** The shape of a look in a pack. */
export const LOOK = s.union([
	s.object({ model: MODEL }, STRICT),
	s.object({ figure: FIGURE }, STRICT),
	s.object({ walker: WALKER }, STRICT),
]);

/** Four, five, six and seven numbers. */
type Four = [number, number, number, number];
type Five = [number, number, number, number, number];
type Six = [number, number, number, number, number, number];
type Seven = [number, number, number, number, number, number, number];

/** What something is made of. */
export type Material = InferOutput<typeof MATERIAL>;

/** Wider or narrower along each axis. */
type Stretch = [x: number, y: number, z: number];

/** One piece of a model. */
export type Solid = { color: string; material?: Material } & (
	| { box: Six; turn?: number }
	| { ball: Four; stretch?: Stretch; leaf?: number; isJagged?: boolean }
	| { limb: Seven; end?: number }
	| { cone: Five }
	| { tube: Five; end?: number; stretch?: Stretch }
	| { dome: Four; stretch?: Stretch }
	| { roof: Six; along: "x" | "y"; gable?: string; hip?: number }
	| { pyramid: Six }
	| { wheel: Four; spokes?: number }
	| {
			drape: Point;
			rings: Array<[height: number, radius: number]>;
			folds?: number;
			lean?: number;
			arc?: [middle: number, half: number];
			stretch?: Stretch;
	  }
	| { hull: Point; ribs: Four[]; flare?: number; deck?: number }
	| { sail: [Point, Point, Point, Point]; belly?: number }
	| { patch: Four }
);

/** A point of a model. */
export type Point = [x: number, y: number, z: number];

/** How a figure is dressed and what it holds. */
export type Figure = Omit<Loose<InferOutput<typeof FIGURE>>, "mount"> & {
	mount?: {
		kind: "horse" | "camel" | "elephant" | "hover";
		color: string;
		cloth?: string;
		mane?: string;
		isBarded?: boolean;
		tow?: Solid[];
	};
};

/** A machine on legs. */
export type Walker = Omit<InferOutput<typeof WALKER>, "solids"> & { solids: Solid[] };

/** A few solids, and how they behave. */
export type Model = Omit<Loose<InferOutput<typeof MODEL>>, "solids" | "strikes"> & {
	solids: Solid[];
	strikes?: Solid[];
};

/** How something looks. */
export type Look = { model: Model } | { figure: Figure } | { walker: Walker };

/**
 * The problems of every look of a pack.
 * @yields Each problem, with the name of its look.
 */
export function* lookProblems(looks: Record<string, unknown>): Generator<string> {
	for (let [id, look] of Object.entries(looks)) {
		if (!s.parseSafe(LOOK, look).success) yield `looks.${id}: this is no model, figure or walker`;
	}
}

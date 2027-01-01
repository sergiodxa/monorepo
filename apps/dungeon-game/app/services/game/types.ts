/**
 * The shapes the engine works with: the character, the foes, the rooms and what the player pressed.
 * Positions are art pixels inside the current room, measured at a figure's feet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "./allies/kinds/index";
import type { Ally } from "./allies/state";
import type { Bestiary } from "./bestiary/state";
import type { Telling } from "./bestiary/state";
import type { CheatProgress } from "./cheats/state";
import type { CompanyProgress, TrustStep } from "./companions/state";
import type { SpokenMoment } from "./companions/voice";
import type { MagicDamageType } from "./damage";
import type { DayNews } from "./economy/day";
import type { EconomyProgress, HomeStage } from "./economy/state";
import type { FoeMind, Stray } from "./foes/mind";
import type { Move } from "./foes/moves";
import type { Falls } from "./foes/species";
import type { Throw } from "./foes/throws";
import type { Burst, Trait } from "./foes/traits";
import type { Foreboding } from "./foreboding";
import type { GrowthNews, GrowthProgress } from "./growth/types";
import type { Fate } from "./guildmates/lost";
import type { Remembered } from "./guildmates/others/state";
import type { GuildmatesProgress } from "./guildmates/stories";
import type { VisitId } from "./homes";
import type { Horde } from "./hordes/horde";
import type { LastBlow } from "./last-blow";
import type { Library } from "./library";
import type { Rising } from "./lords/circle";
import type { Boon } from "./magic/boons";
import type { SentBack } from "./magic/branches/protection/fight";
import type { MagicProgress } from "./magic/progress";
import type { SpellId } from "./magic/spells";
import type { MountId } from "./mounts/kinds";
import type { Meeting as AnimalMeeting } from "./mounts/meeting";
import type { Mount } from "./mounts/riding";
import type { MountProgress } from "./mounts/state";
import type { Feats } from "./named/feats";
import type { TownSaying } from "./neighborhood/sayings";
import type { KeepsakeHunt, NeighborhoodProgress, PlaceId } from "./neighborhood/state";
import type { NoticeLog } from "./notices";
import type { Settled } from "./older";
import type { Attributes } from "./progress";
import type { EscortEnd } from "./requests/escorts";
import type { Request, RequestLog } from "./requests/state";
import type { RivalLog, RivalNews } from "./rivals/state";
import type { SlimeSpecies } from "./styles/slimes/species";
import type { Tiamat } from "./tiamat/tiamat";
import type { Veil } from "./veil";
import type { Veteran, VeteranLog } from "./veterans/state";
import type { Finding } from "./weaknesses";
import type { HitEffects } from "./weapons/effects";
import type { Shooting } from "./weapons/moves";
import type { Leaving } from "./world/leavings";
import type { FragmentId, RoomWorld, StratumId, WorldProgress } from "./world/types";

import { KINGS } from "./kings/kinds";
import { LORDS } from "./lords/kinds";
import { SET_PIECES } from "./sets/kinds";
import { STYLE_SPECIES } from "./styles/species";
import { TIAMAT_HEADS } from "./tiamat/kinds";

/** A point or a direction. */
export interface Vector {
	x: number;
	y: number;
}

/** Where a figure faces. */
export type Facing = "down" | "up" | "left" | "right";

/** What the player is holding down in one step, already free of any device. */
export interface Controls {
	/** The direction to move, at most one unit long. */
	move: Vector;
	/** Whether the button of each hand is held: it does whatever that hand holds. */
	right: boolean;
	left: boolean;
	/** Dodges, or uses what is nearby when no foe is awake. */
	dodge: boolean;
	run: boolean;
	item: boolean;
	/** Chooses the belt's other item. */
	swap?: boolean;
	/** Where the right stick or a finger that aims points, up to one unit long. */
	aim?: Vector;
	/** Whether a finger is back on the button it aims from, so letting go does nothing. */
	cancel?: boolean;
	/** Whether the button of each spell is held, in the order of the slots. */
	spells?: readonly boolean[];
}

/** A hand of the character. Both do the same; the player chooses what each one holds. */
export type Hand = "right" | "left";

/** What wears down as it stops hits. */
export interface Protection {
	/** The strongest hit it stops when whole; zero stops nothing. */
	protection: number;
	/** From 1, whole, to 0, broken. */
	condition: number;
	/** Multiplies how fast it wears; a missing value is the plain rate. */
	wear?: number;
}

/** What the character is doing. `time` counts up from the start of the action. */
export type HeroAction =
	| { kind: "free" }
	| {
			kind: "swing";
			time: number;
			step: number;
			struck: Set<number>;
			hand: Hand;
			weapon: WeaponKind | "fists";
			/** Whether it is a heavy hit, which only what fills both hands has. */
			isHeavy: boolean;
	  }
	| {
			kind: "charge";
			time: number;
			hand: Hand;
			weapon: WeaponKind | "fists";
			isHeavy: boolean;
	  }
	| {
			kind: "spin";
			time: number;
			struck: Set<number>;
			hand: Hand;
			weapon: WeaponKind | "fists";
	  }
	| { kind: "dodge"; time: number; direction: Vector; evaded: boolean }
	/** The lunge behind a raised shield, with the foes it has already thrown down. */
	| { kind: "ram"; time: number; direction: Vector; struck: Set<number> }
	| { kind: "drink"; time: number; potion: PotionKind }
	| { kind: "recall"; time: number }
	| { kind: "stagger"; time: number; length: number }
	| { kind: "fallen"; time: number };

/** The character during a trip. */
export interface Hero extends Vector {
	facing: Facing;
	action: HeroAction;
	stamina: number;
	/** Time left before stamina starts to return. */
	breath: number;
	/** What the armor worn stops now, read from the gear. */
	readonly armor: Protection;
	/** The condition of the shield carried, read from the gear; zero without one. */
	readonly shield: number;
	/** How long the shield has been up, or null while it is down. */
	guard: number | null;
	wounds: number;
	/** The healing potions left on the belt. */
	readonly potions: number;
	/** Time left safe from hits after taking one. */
	safe: number;
	/** Seconds left on fire, which wears the armor. */
	burning: number;
	/** Seconds left of slowness. */
	slowed: number;
	/** Seconds left of poison, which takes stamina. */
	poisoned: number;
	/** The stamina that poison takes each second; the strongest one still in the body counts. */
	venom: number;
	/** Where a drawn bow points; null while none is drawn. */
	aim: Vector | null;
	/** The next hit of each hand's chain, the right one for what fills both, and the time left to press it. */
	chain: { right: number; left: number; time: number };
	/** Hits connected in a row and the time left to land another. */
	combo: { hits: number; time: number };
	/** A press waiting for the current action to end. */
	buffer: { press: Hand | "dodge" | "item"; time: number } | null;
	/** Pixels walked, which pace the steps of the animation. */
	walked: number;
	/** Whether the character is moving in this step. */
	moving: boolean;
	/** Seconds a full charge has been held standing still; zero while there is none. */
	held: number;
	/** Seconds since the last roll something passed through, or null before the first. */
	evaded: number | null;
	/** Seconds since the last roll ended, whatever it was for; missing before the first. */
	rolled?: number;
	/** Seconds the character has stood their ground, without walking or rolling. */
	firm?: number;
	/** Seconds left of a stamina potion, while every action costs less; missing before the first. */
	tireless?: number;
	/** Seconds left for the next hit to be the one Hermes makes stronger. */
	primed?: number;
	/** Seconds left until Poseidon can give mana back again. */
	ebbing?: number;
	/** Seconds left for the next earth spell to be the one Pachamama makes stronger. */
	rooted?: number;
	/** The earth spell she made stronger, until another one of earth is cast. */
	sprouting?: SpellId | null;
	/** The hand whose weapon flashes after a finisher, and the seconds left to link something to it. */
	link?: { hand: Hand; time: number } | null;
	/** Whether something was pressed since the last hit began, which leaves its finisher without a flash. */
	rushed?: boolean;
	/** The hand a thrown weapon has just come back to, until it throws again or lets go of its button. */
	caught?: Hand | undefined;
	/** The hand and the number of the last swing that landed, and whether it followed one of the other hand. */
	strikes?: { hand: Hand; swing: number; isOther: boolean };
	/** The spells cast and the arrows let go, which some pieces with a name count. */
	casts?: number;
	/** What hides the character from the foes, or null once it ends; missing before the first. */
	veil?: Veil | null;
	/** Whether a spell has just marked the weapon for its next hit, or the swing that hit is part of. */
	carved?: boolean | number;
	shots?: number;
	/** What spells left on the character for a while, each until its own time or its uses end. */
	boons?: ReadonlyArray<Boon>;
	/** What the powers of the pieces in use remember; missing until one of them needs it. */
	feats?: Feats;
	/** Seconds left until the eye of Horus can stop another wound. */
	unguarded?: number;
	/** The animal of the trip, ridden or not; null or missing without one. */
	mount?: Mount | null;
	/** What drags them along: the way with its speed, in pixels each second, and the seconds left. */
	dragged?: { way: Vector; left: number };
}

/** Every species, by the stratum it is met in, then the bosses, and the ones that came with a style at the end. */
export const SPECIES = [
	"skeleton",
	"archer",
	"bat",
	"guard",
	"wolf",
	"goblin",
	"goblin-archer",
	"spider",
	"treant",
	"sprite",
	"wasp",
	"hunter",
	"eel",
	"drowned",
	"crab",
	"siren",
	"jelly",
	"golem",
	"salamander",
	"imp",
	"smith-shade",
	"turret",
	"ice-wolf",
	"fallen",
	"wisp",
	"frost-archer",
	"wight",
	"bellringer",
	"lantern-moth",
	"quarry-ram",
	"geode-mole",
	"prism-heron",
	"dial-tortoise",
	"marble-dancer",
	"hollow-shepherd",
	"guardian",
	"minotaur",
	"arachne",
	"hydra",
	"talos",
	"fenrir",
	"fafnir",
	"typhon",
	"leviathan",
	"lindorm",
	"nidhogg",
	"ladon",
	"forerunner",
	...STYLE_SPECIES,
	...KINGS,
	...LORDS,
	...TIAMAT_HEADS,
] as const;

/** A species of foe. */
export type FoeSpecies = (typeof SPECIES)[number];

/** The species of the first floors, whose numbers are in `FOES`. */
export type FirstSpecies = "skeleton" | "archer" | "bat" | "guard";

/** What a foe is doing. `time` counts up from the start; `move` is the attack, for species with several. */
export type FoeAction =
	| { kind: "idle"; time: number }
	| { kind: "hunt"; time: number }
	| { kind: "windup"; time: number; aim: Vector; move?: string }
	| { kind: "charge"; time: number; aim: Vector; struck: boolean; move?: string }
	/** An attack or a call done standing. */
	| { kind: "act"; time: number; length: number; move: string; aim: Vector }
	/** Beaten, and staying in the room. */
	| { kind: "yield"; time: number }
	| { kind: "rest"; time: number; length: number }
	| { kind: "stagger"; time: number; length: number; push: Vector };

/** A monster in a room. */
export interface Foe extends Vector {
	id: number;
	species: FoeSpecies;
	/** Another color, more power and one more wound. */
	strong: boolean;
	/** Another color and a much larger crystal. */
	rare: boolean;
	/** Multiplies the power of its attacks, more on deeper floors. */
	might: number;
	facing: Facing;
	/** Its shield's condition, from 1, whole, to 0, gone for good; null for a species without one. */
	shield: number | null;
	/** The condition its shield loses for each point of power it stops. */
	shieldWear: number;
	/** How long it has been looking the wrong way, for the species that turns slowly. */
	turning: number;
	action: FoeAction;
	stamina: number;
	armor: Protection;
	/** Wounds left before it falls. */
	life: number;
	/** Seconds left on fire; zero for one that is not burning. */
	burning: number;
	/** Seconds left of slowness. */
	slowed: number;
	/** Seconds left of poison. */
	poisoned: number;
	/** Seconds left until it is dry; `isSoaked` answers whether it is wet now. */
	soaked: number;
	/** The silk around it: whether it still holds it, and the seconds until a spider can wrap it again. */
	wrapped?: { isHeld: boolean; again: number };
	/** Seconds left of the sign that it has noticed the character; zero while it shows none. */
	noticed: number;
	/** Whether a hit it never saw coming woke it, until it turns to the character and shows its sign. */
	surprised: boolean;
	walked: number;
	/** Whether it belongs to the mission of the character's god. */
	isMission?: boolean;
	/** Whether it is far larger than the rest of its species, as the one Thor asks to be brought down. */
	isGiant?: boolean;
	/** Whether it is what another one split into: half as large, and with nothing on it to take. */
	isSmall?: boolean;
	/**
	 * Whether it came out of another foe during the fight, by splitting or by being called. It is worth a crystal and
	 * its experience, and leaves nothing else, so nobody can farm items from it.
	 */
	isSpawned?: boolean;
	/** Whether it came with the horde of a hall, which takes it back when the character leaves. */
	isHorde?: boolean;
	/** Whether it serves a king: one it called goes away once the character leaves the room, and one that holds a room of its floor stays. */
	serves?: boolean;
	/** What a slime king is made of: its variant, how large it was whole as a share of the largest one, and how many times a common slime it is now. */
	slime?: { variant: SlimeSpecies; girth: number; size: number };
	/** Whether it is the dummy of the yard, which is hit without being hurt. */
	isDummy?: boolean;
	/** What it has on top of its species, as a champion does; missing for a plain one. */
	traits?: ReadonlyArray<Trait>;
	/** The attacks it has in the place of those of its species. */
	moves?: ReadonlyArray<Move>;
	/** What it does the first time it runs out of life, in the place of what its species does. */
	falls?: Falls;
	/** The stratum a guardian is made of. */
	stratum?: StratumId;
	/** What a body that got up has on it, which it leaves when it falls, and which of the fallen it was. */
	risen?: { item: Item; who: number };
	/** The rival it is, by its id; missing for any other foe. */
	rival?: string;
	/** The request somebody made about it, by its id, which gives it its name. */
	request?: string;
	/** The veteran it is, with its name; missing for any other foe. */
	veteran?: Veteran;
	/** What it remembers of the fight; one made without it gets it the first time it is needed. */
	mind?: FoeMind;
}

/** What a foe's shot looks like. */
export type ArrowLook =
	| "arrow"
	| "web"
	| "venom"
	| "fire"
	| "ice"
	| "bolt"
	| "stone"
	| "wind"
	| "ray"
	| "dart"
	| "bandage"
	| "spine"
	| "water"
	| "fist"
	| "wave"
	| "energy"
	| "nail"
	| "gloom"
	| "ghost-flame"
	| "feather";

/** An arrow in flight. */
export interface Arrow extends Vector {
	velocity: Vector;
	power: number;
	/** Whether a well-timed block sent it back at the foes. */
	returned: boolean;
	/** The spell that sent it back, with the power it lands with; a block leaves it out. */
	sent?: SentBack;
	/** The ally of wind that turned it, and whether it sent it back at the foes. */
	turned?: { by: Ally; goesBack: boolean };
	/** What a foe's shot looks like; a missing one is a plain arrow. */
	look?: ArrowLook;
	/** Whether it left a slit in a wall, so it hits foes as well. */
	trap?: boolean;
	/** Whether a strong foe or a boss shot it. */
	strong?: boolean;
	/** Who shot it, or the trap it left. */
	by?: LastBlow;
	/** What it does to another foe, when whoever shot it was deceived. */
	stray?: Stray;
	/** What a foe's shot leaves on the character. */
	effects?: HitEffects;
	/** What the character's own arrows have besides; missing on a foe's. */
	shot?: {
		hand: Hand;
		/** What shot it, which it keeps after the hand changes weapons. */
		weapon: Shooting;
		/** Whether it is the one that ends its chain. */
		isLast: boolean;
		range: number;
		through: number;
		struck: Set<number>;
		effects: HitEffects;
		/** Seconds the string was held standing still once fully drawn. */
		held?: number;
		/** Whether the string was drawn all the way. */
		isFull?: boolean;
		/** The way there and back of a weapon that returns to the hand; missing on what is shot for good. */
		disc?: Disc;
	};
}

/** Where a weapon that comes back is on its way. */
export interface Disc {
	/** The piece itself, by its id: its flight ends if the hand changes it for another. */
	item: string;
	/** Going, turning at the end, going for one more foe, coming back, or circling whoever threw it. */
	part: "out" | "staying" | "seeking" | "home" | "around";
	/** Seconds on that part. */
	time: number;
	/** Seconds it stays at the end. */
	stays: number;
	/** How many times wider than any other it cuts; missing for one as wide. */
	wide?: number;
	/** The foes it cut on the way out. */
	met: Set<number>;
	/** The foe it goes for. */
	seeks?: number | undefined;
	/** The angle its circle begins at. */
	from?: number;
}

/** A crystal on the floor, by the index of its size. */
export interface Crystal extends Vector {
	size: number;
	time: number;
}

/** Something the character can use when it is close and no foe is awake. */
export interface Fixture extends Vector {
	kind:
		| "bed"
		| "statue"
		| "stairs-down"
		| "stairs-up"
		| "bag"
		| "passage"
		| "campfire"
		| "embers"
		| "door"
		| "dungeon"
		| "counter"
		| "high-altar"
		| "memorial"
		| "chest"
		| "bookcase"
		| "showcase"
		| "notice-board"
		| "street-board"
		| "loot"
		/** The stairs between the lair of Tiamat and its door. */
		| "lair-stairs";
	/** What lies on the floor, for `loot`; small loot goes in the bag by walking over it, and the rest waits for the button. */
	item?: Item;
	/** Whether the character left an item there on purpose, so the glow does not bring it back. */
	isLeft?: boolean;
	/** Whether a chest was already opened. */
	isOpen?: boolean;
	/** The building a door or a counter belongs to; a door seen from inside leads to the street. */
	building?: BuildingId;
}

/** The buildings of the town. */
export type BuildingId =
	| "home"
	| "guild"
	| "smith"
	| "shop"
	| "church"
	| "bank"
	| "workshop"
	| "house-1"
	| "inn"
	| "house-5";

/** The houses that stand empty until somebody opens a place in them. */
export type HouseId = "house-1" | "house-5";

/** The buildings that trade, each with a keeper behind a counter. */
export type TradeId = "guild" | "smith" | "shop";

/** The buildings of the town the character can go inside of, besides their home. */
export type InteriorId = TradeId | VisitId | HouseId | "church";

/** The keeper of a building that trades, who stays behind the counter and faces down. */
export interface Keeper extends Vector {
	id: `keeper-${TradeId}`;
}

/** A building's solid base, in tiles. Its roof is drawn above, and the character walks behind it. */
export interface Building {
	/** The building it is, or the way down to the dungeon. */
	id: BuildingId | "dungeon";
	column: number;
	row: number;
	columns: number;
	rows: number;
	/** The column of its door, in the last row of the base. */
	door: number;
}

/** What stands in the streets. */
export type PropKind =
	| "well"
	| "lamp"
	| "bench"
	| "crate"
	| "barrel"
	| "stall"
	| "sign"
	| "notice-board"
	| "brazier"
	| "column"
	| "statue"
	| "scarecrow"
	| "apple-tree"
	| "clothesline"
	/** A bale of hay and the water of the ranch. */
	| "hay"
	| "trough"
	/** A pole of the lanterns of a feast, and one of its long tables. */
	| "feast-pole"
	| "feast-table";

/** Something solid in the streets, by the tile of its left end. */
export interface Prop {
	kind: PropKind;
	column: number;
	row: number;
}

/** Everyone who has a corner of the town of their own. */
export type Townsperson =
	| "neighbor-1"
	| "neighbor-2"
	| "neighbor-3"
	| "neighbor-4"
	| "neighbor-5"
	| "neighbor-6"
	| "neighbor-7"
	| "neighbor-8"
	| "adventurer-1"
	| "adventurer-2"
	| "adventurer-3"
	| "adventurer-4"
	| "adventurer-5"
	| "adventurer-6"
	| "adventurer-7"
	| "adventurer-8"
	| "adventurer-9"
	| "adventurer-10"
	| "adventurer-11"
	| "adventurer-12"
	| "adventurer-13"
	| "adventurer-14"
	| "adventurer-15"
	| "adventurer-16"
	| "adventurer-17"
	| "adventurer-18"
	| "adventurer-19"
	| "adventurer-20"
	| "adventurer-21";

/** Everyone who walks the town's streets, with the one who went before when they wait for a trip. */
export type PersonId = Townsperson | "noa";

/** Someone in the town, who strolls around their own corner of it. */
export interface Person extends Vector {
	id: PersonId;
	facing: Facing;
	moving: boolean;
	walked: number;
	/** Whether they have stopped to speak with the character. */
	talking: boolean;
	/** The place they never wander far from. */
	post: Vector;
	/** Whether they wait for the character there, and look around instead of strolling. */
	waits?: boolean;
	/** Where they are walking to, or null while they stand. */
	goal: Vector | null;
	/** Time left before they do something else. */
	pause: number;
}

/** What someone is saying: `line` counts from 0 up to the last of the lines each person has. */
export interface Speech {
	person: PersonId;
	line: number;
	/** The part of the dungeon's story they tell this time, in place of the line. */
	fragment?: FragmentId;
	/** The lost piece they bring back, in place of the line, and whether it waits for room in the bag. */
	returned?: { item: Equipment; isWaiting: boolean };
	/** The chapter of their story they are telling and the line of it, in place of the line; both count from 0. */
	story?: { chapter: number; part: number; isWithout?: boolean };
	/** What they say about whoever did not come back, in place of the line. */
	word?: Fate;
	/** What they say of how the character and they met below, in place of the line. */
	later?: Remembered;
	/** What they say about something they asked for, in place of the line. */
	request?: Request & { says: "accepted" | "declined" | "waiting" | "thanks" };
	/** What they say about the town or about a fight, in place of the line. */
	town?: TownSaying;
	/** What they tell of a kind of foe, in place of the line. */
	telling?: Telling;
}

/** The sides a room can open on. */
export type Side = "up" | "down" | "left" | "right";

/** One screen of the dungeon, the character's own room, or the whole town. */
export interface Room {
	/** The home the character owns, in the rooms that show it: the home itself and the town. */
	home?: HomeStage;
	/** Whether the tables of the feast are out, in the town. */
	isFeast?: boolean;
	/** Whether the ranch is open, in the town. */
	isRanch?: boolean;
	id: number;
	/** Its place on the floor's grid. */
	at: Vector;
	/** Rows of tiles: `#` wall, `o` pillar, `x` floor under furniture, `.` floor. */
	tiles: string[];
	/** The room each open side leads to. */
	doors: Partial<Record<Side, number>>;
	/** Steps from the entrance by the way its floor was laid with; a loop may make them fewer. */
	depth: number;
	foes: Foe[];
	fixtures: Fixture[];
	crystals: Crystal[];
	/** The horde of a hall, until it falls. */
	horde?: Horde;
	/** The lord coming out of the circle of a sanctuary. */
	rising?: Rising;
	/** The animal that waits in it, while the character is there. */
	animal?: AnimalMeeting;
	/** Tiamat, from the moment her circle is touched until it carries her away. */
	tiamat?: Tiamat;
	/** What a fallen foe left about to burst. */
	bursts?: Burst[];
	/** What foes have thrown: in the air, or lying with its fuse lit. */
	throws?: Throw[];
	/** What lies on the floor for a while: puddles, frost, shadow and sprouts. */
	leavings?: Leaving[];
	visited: boolean;
	/** Whether an earlier trip walked it, so the map shows it from the start. */
	known?: boolean;
	/** What its stratum puts in it; missing in the town and on floors made without a world. */
	world?: RoomWorld;
}

/** Every effect an item or a spell can have, from the one list both draw from. */
export const EFFECTS = [
	"burn",
	"explode",
	"poison",
	"slow",
	"stun",
	"push",
	"pierce",
	"bounce",
	"multiply",
	"chase",
	"area",
	"stamina",
	"mana",
	"luck",
] as const;

/** One of the shared effects. */
export type EffectId = (typeof EFFECTS)[number];

/** An effect with how much of it there is, in the unit `EFFECT_AMOUNTS` gives for it. */
export interface Property {
	effect: EffectId;
	amount: number;
}

/** The ranks of equipment, from the plainest to the rarest. */
export const RARITIES = [
	"common",
	"uncommon",
	"rare",
	"epic",
	"legendary",
	"mythic",
	"trophy",
	"set",
] as const;

/** How rare a piece of equipment is, which sets how many properties it has. */
export type Rarity = (typeof RARITIES)[number];

/** The kinds of weapon. */
export const WEAPON_KINDS = [
	"dagger",
	"short-sword",
	"long-sword",
	"heavy-sword",
	"hammer",
	"spear",
	"bow",
	"cestus",
	"staff",
	"scepter",
	"trident",
	"sling",
	"chakram",
] as const;

/** A kind of weapon. */
export type WeaponKind = (typeof WEAPON_KINDS)[number];

/** What equipment is made of. */
export type Material = "wood" | "leather" | "iron" | "steel" | "orichalcum";

/** The places the character wears equipment in, in the order the menus show them. */
export const SLOTS = ["right", "left", "head", "body", "feet", "accessory"] as const;

/** A place to wear equipment. */
export type Slot = (typeof SLOTS)[number];

/** The places armor is worn in. */
export type ArmorSlot = "head" | "body" | "feet";

/** The pieces with a name of their own, each with an effect no other has. */
export const UNIQUES = [
	"gram",
	"fenrir",
	"svalinn",
	"tarnhelm",
	"mjolnir",
	"gungnir",
	"aegis",
	"talaria",
	"asterion",
	"mantle",
	"lerna",
	"nail",
	"gleipnir",
	"harpe",
	"carnwennan",
	"muramasa",
	"damocles",
	"fragarach",
	"excalibur",
	"durandal",
	"surt",
	"tizona",
	"ascalon",
	"hercules",
	"hephaestus",
	"trident",
	"lugh",
	"houyi",
	"odysseus",
	"artemis",
	"eryx",
	"grendel",
	"melankomas",
	"asclepius",
	"wukong",
	"gridr",
	"ayamur",
	"osiris",
	"circe",
	"ajax",
	"fafnir",
	"ra",
	"achilles",
	"nemea",
	"fleece",
	"leagues",
	"theseus",
	"thoth",
	"dead",
	"sibyl",
	"philosopher",
	"pearl",
	"eris",
	"mimir",
	"yaga",
	"orpheus",
	"draupnir",
	"gyges",
	"andvari",
	"horus",
	"scarab",
	"magatama",
	"gjallarhorn",
	"amalthea",
	"olifant",
	"sigrdrifa",
	"rok",
	"jelling",
	"dionysus",
	"agamemnon",
	"tutankhamun",
	"amphitrite",
	"retiarius",
	"gaebulg",
	"tathlum",
	"waraka",
	"balearic",
	"hyacinthus",
	"acrisius",
	"phaistos",
	"scale",
	"etna",
	"hide",
	"slough",
	"root",
	"apple",
	"medea",
	"spartacus",
	"nuada",
	"joyeuse",
	"dagda",
	"quixote",
	"triton",
	"robin",
	"ayar",
	"discobolus",
	"enkidu",
	"merlin",
	"midas",
	"arthur",
	"nights",
	"morgana",
	"crystal",
	"oberon",
	"rosetta",
	"ironmask",
	"moctezuma",
	"beowulf",
	"puss",
	"aladdin",
	"freya",
	"ancile",
	"mirror",
	"world",
	"prophecy",
	"charge",
	"chiron",
	"augustus",
	"lake",
	"panacea",
	"hebe",
	"ochain",
	"brynhild",
	"leonidas",
	"atlas",
	"stymphalus",
	"hippolyta",
	"hydra",
	"salamander",
	"snowflake",
	"brontes",
	"nereus",
	"aeolus",
	"troy",
	"duban",
	...SET_PIECES,
] as const;

/** A piece with a name of its own. */
export type UniqueId = (typeof UNIQUES)[number];

/** What every piece of equipment has. */
interface Made {
	/** The same for as long as the piece exists, wherever it is kept. */
	id: string;
	rarity: Rarity;
	/** The floor it is made for, which sets its power. */
	level: number;
	properties: Property[];
	/** The name of a piece that has one of its own. */
	unique: UniqueId | null;
	/** Whether it was given for free, so nobody buys it. */
	isGift?: boolean;
	/** Whether luck made it of a better rarity, which shows until the character picks it up. */
	isLucky?: boolean;
	/** What it was before its first gem, which is all anybody pays for; missing until then. */
	before?: { rarity: Rarity; level: number };
}

/** What wears down with use. */
interface Worn extends Made {
	material: Material;
	/** From 1, whole, down to 0, when it breaks; a mythic one, a trophy or a piece of a set stays, weaker. */
	condition: number;
	/** The lowest condition it was ever mended from, which its price keeps; missing until the first time. */
	mendedFrom?: number;
}

/** A weapon. */
export interface WeaponItem extends Worn {
	type: "weapon";
	weapon: WeaponKind;
}

/** A shield, for either hand; only one is worn at a time. */
export interface ShieldItem extends Worn {
	type: "shield";
}

/** The objects made for one branch of magic, which appear in the world once a branch names them. */
export const BRANCH_OBJECTS = ["horn", "runestone", "mask"] as const;

/** One of the objects made for a branch. */
export type BranchObject = (typeof BRANCH_OBJECTS)[number];

/** What a mage holds beside a scepter, which strikes nobody and works on every spell. */
export const FOCUS_KINDS = ["book", "orb", "skull", ...BRANCH_OBJECTS] as const;

/** One of the objects made for spells. */
export type FocusKind = (typeof FOCUS_KINDS)[number];

/** An object made for spells, for either hand; only one is held, and never beside a shield. */
export interface FocusItem extends Worn {
	type: "focus";
	focus: FocusKind;
}

/** What one hand can hold. */
export type HeldItem = FocusItem | ShieldItem | WeaponItem;

/** A piece of armor, for the slot it is made for. */
export interface ArmorItem extends Worn {
	type: "armor";
	slot: ArmorSlot;
}

/** A ring or an amulet, which never wears. */
export interface AccessoryItem extends Made {
	type: "accessory";
	shape: "ring" | "amulet";
}

/** The parts monsters leave. */
export const PARTS = ["wing", "bone", "fang", "hide", "ear"] as const;

/** A part of a monster. */
export type PartKind = (typeof PARTS)[number];

/** The book of a spell. */
export interface GrimoireItem {
	type: "grimoire";
	id: string;
	/** The spell it teaches to whoever reads it, which spends it. */
	spell: SpellId;
}

/** Gems of the dungeon, which improve equipment and are always one stack. */
export interface GemItem {
	type: "gem";
	id: "gem";
	count: number;
}

/** Equal things kept together in one slot, however many there are. */
export type StackItem = GemItem;

/** Equipment that wears down and can be mended. */
export type Durable = HeldItem | ArmorItem;

/** Anything a slot can hold. */
export type Equipment = Durable | AccessoryItem;

/** Anything the bag and the chest can hold, told apart by `type`. */
export type Item = Equipment | GemItem | GrimoireItem;

/** What the character wears; null for an empty slot. */
export interface Gear {
	/** A weapon for both hands is always kept here. */
	right: HeldItem | null;
	/** Null beside a weapon for both hands. */
	left: HeldItem | null;
	head: ArmorItem | null;
	body: ArmorItem | null;
	feet: ArmorItem | null;
	accessory: AccessoryItem | null;
}

/** The magic bags the Guild makes, from the free one to the largest. */
export const BAG_SIZES = ["basic", "good", "fine", "master"] as const;

/** The size of a magic bag. */
export type BagSize = (typeof BAG_SIZES)[number];

/** The magic bag; its crystals are counted by the game during a trip. */
export interface Bag {
	size: BagSize;
	items: Item[];
}

/** The chest at home, which nobody else opens. */
export interface Chest {
	items: Item[];
	coins: number;
}

/** What the town's shops remember. */
export interface Market {
	/** The pieces of today's stock already bought. */
	bought: string[];
	/** Items other adventurers took from the character's lost bags, for sale until someone buys them. */
	found: Equipment[];
	/** The bags those items came from. */
	lost: LostBag[];
}

/** A bag other adventurers sold things from, one of which a friend can bring back. */
export interface LostBag {
	/** The same for as long as the bag exists. */
	bag: string;
	/** The ids of what was sold from it. */
	items: string[];
	/** The friend who took a piece off the shelf, which happens once for each bag; null before that. */
	friend: PersonId | null;
	/** The piece waiting with the friend until the character has room for it, or null. */
	kept: Equipment | null;
}

/** A bag left where the character fell. */
export interface DroppedBag extends Vector {
	floor: number;
	room: number;
	/** The value of its crystals, and how many there are. */
	crystals: number;
	count: number;
	coins: number;
	items: Item[];
}

/** The three pieces the smith makes to order. */
export type GearKind = "sword" | "armor" | "shield";

/** The materials the smith works each of them in. */
export interface GearMaterials {
	sword: "iron" | "steel" | "orichalcum";
	armor: "leather" | "iron" | "steel";
	shield: "wood" | "iron" | "steel";
}

/** What the character can drink: the potion that heals, the one of mana and the one of stamina. */
export type PotionKind = "potion" | "mana" | "stamina";

/** Something the belt holds, used with the item button once chosen. */
export type BeltItem = PotionKind | "stone";

/** The character's belt. */
export interface Belt {
	/** The healing potions. */
	potions: number;
	/** The potions of mana and of stamina. */
	mana: number;
	stamina: number;
	stones: number;
	selected: BeltItem;
}

/** The gods the character can choose from. New ones go at the end, since older playthroughs know the first ones. */
export const GODS = [
	"tyr",
	"neith",
	"kagutsuchi",
	"athena",
	"thor",
	"hermes",
	"pollux",
	"skadi",
	"illapa",
	"hecate",
	"shu",
	"pachamama",
	"amaterasu",
	"morrigan",
	"hades",
	"ogun",
	"cernunnos",
	"odin",
	"loki",
	"hephaestus",
	"poseidon",
] as const;

/** One of the gods. */
export type GodId = (typeof GODS)[number];

/** What a job of the Guild asks for: foes of a species, crystals brought out, or a floor reached. */
export type JobGoal =
	| { kind: "hunt"; species: FoeSpecies; count: number }
	| { kind: "crystals"; count: number }
	| { kind: "depth"; floor: number };

/** A job on the Guild's board. */
export interface Job {
	/** The same day, seed and place on the board always give the same one. */
	id: string;
	goal: JobGoal;
	/** The coins paid for it. */
	pay: number;
	/** The last day it can be handed in. */
	due: number;
}

/** What the character has to do with the Guild's jobs. */
export interface JobLog {
	/** The job taken, with how much of it is done; one at a time. */
	taken: (Job & { done: number }) | null;
	/** Today's jobs already taken, which the board no longer offers. */
	closed: string[];
	/** The deepest floor reached when the day began, which today's jobs fit all day long. */
	depth?: number;
}

/** What stays between trips. */
export interface Progress {
	/** The god chosen as the playthrough begins, for all of it; null until then. */
	god: GodId | null;
	/** Whether the Guild knows the character, which gives them their bag and opens the way down. */
	registered: boolean;
	/** How the town sees the character, from 0 to 100. */
	reputation: number;
	jobs: JobLog;
	day: number;
	/** The hour, from 0 up to 24. */
	time: number;
	attributes: Attributes;
	/** Experience earned and still to be applied at the statue. */
	pending: Attributes;
	/** The value of the crystals kept at home. */
	crystals: number;
	/** The coins the character carries, which a fall leaves below with the bag. */
	coins: number;
	gear: Gear;
	belt: Belt;
	bag: Bag;
	chest: Chest;
	/** The bags left in the dungeon. */
	bags: DroppedBag[];
	/** The foes that beat the character, with what each took from those bags. */
	rivals: RivalLog;
	/** The floors whose monster of many years was seen, or is gone. */
	veterans: VeteranLog;
	market: Market;
	/** The chests opened today, as `floor/room`, and the floors a guardian came to, as `floor/guardian`. */
	opened: string[];
	/** How many pieces have been made so far, which gives each its id and its own luck. */
	made: number;
	/** The deepest floor reached. */
	deepest: number;
	/** The floors whose passage between both stairs is open. */
	passages: number[];
	/** What the dungeon remembers of this playthrough. */
	world: WorldProgress;
	/** The money, the home and the news of the town. */
	economy: EconomyProgress;
	/** Whether the glow that gathers loot goes down with the character. */
	hasGlow: boolean;
	/** The spells known, by the button that casts each. */
	magic: MagicProgress;
	/** The bookcase at home, and every spell the character ever got. */
	library: Library;
	/** The levels already finished, their skills, and the god's mission; `attributes` is the layer in progress. */
	growth: GrowthProgress;
	/** The cheats in use, and whether any ever was. */
	cheats: CheatProgress;
	/** The animals that trust the character, and where the next one waits. */
	mounts: MountProgress;
	/** Whether the smith already told the character what the gems are for. */
	knowsGems: boolean;
	/** The pieces of the sets of other gods found since the last one of their own. */
	strayPieces: number;
	/** What an older save had that the game no longer does, given back, until the character is told; or null. */
	settled: Settled | null;
	/** What the player found out about the weaknesses of each species, by hitting them. */
	findings: Finding[];
	/** What the character has lived with the other adventurers of the Guild. */
	guildmates: GuildmatesProgress;
	/** Which of them are hired to go down with the character, and how well each one knows them. */
	company: CompanyProgress;
	/** What the people of the town ask for. */
	requests: RequestLog;
	/** How many adventurers were brought home safe, which the inn grows with. */
	inn: number;
	/** How the town changes with time, and what it says about it. */
	neighborhood: NeighborhoodProgress;
	/** What was read on the board in the street. */
	notices: NoticeLog;
	/** What the character knows of each kind of foe, and the ones with a name that fell. */
	bestiary: Bestiary;
}

/** Something that happened in a step, for the page to draw and sound. */
export interface GameEvent extends Vector {
	kind:
		| "step"
		| "swing"
		| "spin"
		| "charged"
		| "flash"
		| "linked"
		| "dodge"
		/** The character got on the animal or off it, a hit scared it, it ran away or came back, or its bar ran out. */
		| "mounted"
		| "mount-found"
		/** An animal runs from the character, plays with them, opens for them, or leaves for another floor. */
		| "mount-startled"
		| "mount-played"
		/** A skunk lets its smell out, a boar takes aim or pushes somebody, and a porcupine raises its quills or pricks a foe. */
		| "mount-reeked"
		| "mount-aimed"
		| "mount-bumped"
		| "mount-bristled"
		| "mount-pricked"
		| "mount-opened"
		| "mount-away"
		/** The ranch opens, and the character picks who comes along or the one who already does. */
		| "ranch-opened"
		| "mount-chosen"
		| "mount-same"
		| "dismounted"
		| "mount-hurt"
		| "mount-fled"
		| "mount-back"
		| "mount-tired"
		| "hit"
		| "stopped"
		| "weak"
		| "resisted"
		| "immune"
		| "blocked"
		| "parried"
		| "broken"
		| "shattered"
		| "wounded"
		| "tired"
		| "shot"
		| "fell"
		| "crystal"
		| "drank"
		| "bag"
		| "slept"
		| "prayed"
		| "unmoved"
		| "travelled"
		| "arrived"
		| "opened"
		| "rested"
		| "fallen"
		| "rescued"
		| "door"
		| "closed"
		| "talked"
		/** Somebody told something of a kind of foe that was not in the bestiary. */
		| "bestiary-told"
		/** What neighbors said of a kind of foe turned out right or wrong. */
		| "rumor-ended"
		/** So many of a kind fell at a depth that everybody knows where to hit it there. */
		| "spots-known"
		| "returned"
		| "counter"
		| "worn"
		| "lost"
		| "swapped"
		| "recalling"
		| "interrupted"
		| "recalled"
		| "chosen"
		| "job-ready"
		| "job-failed"
		| "request-answered"
		| "request-done"
		/** A foe left what somebody asked for, which the character has at once. */
		| "gathered"
		| "request-paid"
		| "request-failed"
		/** The town is having a feast, and the character ate at it. */
		| "feast"
		| "feasted"
		/** One more of the things a neighbor collects, and the whole set handed over. */
		| "keepsake"
		| "keepsakes-whole"
		/** Somebody decided to open a place, a place opened, and the character ate at the kitchen. */
		| "place-planned"
		| "place-opened"
		| "dined"
		/** A foe somebody asked about fell. */
		| "wanted-beaten"
		/** A foe with a name for its many years fell. */
		| "veteran-beaten"
		| "noticed"
		| "looted"
		/** A piece just taken from the floor that the character put on at once. */
		| "dressed"
		/** The way out of the dungeon, waiting for a second step because a great find would stay below. */
		| "left-behind"
		/** A piece that luck made better has just fallen. */
		| "lucky"
		| "full"
		| "unlocked"
		| "drawn"
		| "loosed"
		| "whirled"
		| "caught"
		| "called"
		/** A golden slime is in the room the character has just come into. */
		| "golden"
		| "emerged"
		/** A foe was hit by the one that hunts it, or is gone after the last of its bites. */
		| "mauled"
		| "eaten"
		| "hid"
		| "slam"
		| "burst"
		| "roared"
		| "crumbled"
		| "yielded"
		| "shut"
		| "unshut"
		| "boss"
		| "guarded"
		| "boss-gone"
		| "trophy"
		/** A piece of a set that whoever fell has just left. */
		| "set-piece"
		| "spores"
		| "sheltered"
		| "searched"
		| "risen"
		| "answered"
		| "blessed"
		| "unblessed"
		| "refused"
		| "ended"
		| "growth"
		| "saved"
		| "heard"
		| "morning"
		| "contained"
		| "horde"
		| "horde-came"
		| "horde-gone"
		/** A king that fell, and one whose call was cut short. */
		| "king-gone"
		/** The circle of a sanctuary the character touched, and its lord once it is out. */
		| "circle-lit"
		| "lord-came"
		/** The lord of an element that fell in its sanctuary. */
		| "lord-gone"
		/** The key Fafnir leaves the first time it falls, and a seal of the door it opens that lights up. */
		| "lair-key"
		| "seal-lit"
		/** The door of the lair, touched while a seal is dark, or opened. */
		| "lair-shut"
		| "lair-open"
		/** Tiamat as she comes out, moves her circle, loses a bar, strikes with a claw, loses a head and is carried away. */
		| "tiamat-came"
		| "tiamat-moved"
		| "tiamat-rose"
		| "tiamat-clawed"
		| "tiamat-slept"
		| "tiamat-gone"
		/** The floor a king had taken, free again. */
		| "freed"
		| "call-cut"
		| "dummy"
		| "beheld"
		| "alms"
		| "warded"
		| "deflected"
		| "tended"
		| "barriered"
		| "splintered"
		| "covered"
		| "hardened"
		| "shook"
		| "thundered"
		/** A foe turned to gold, one that dances, and the coins one that falls so leaves. */
		| "gilded"
		| "dancing"
		/** A foe that froze, one the ravens have just pecked, and a blow a piece took for the character. */
		| "frozen"
		| "pecked"
		/** A hit that took one of the elements of Tiamat, her heads of light as they rise, and one of them as it strikes. */
		| "colored"
		| "heads-rose"
		| "head-struck"
		/** A lunge behind the shield as it starts, and a foe it throws down. */
		| "rammed"
		| "floored"
		| "guarding"
		/** What a shield with a name gives: stamina once lowered, mana from a spell, part of a wound, a faster potion. */
		| "repaid"
		| "absorbed"
		| "soothed"
		| "poured"
		/** What the shields that strike back do: one screams, one lights its ring, one strikes, one keeps a blow or lets them all go, one poisons, one shoots feathers and one leaves the arm. */
		| "screamed"
		| "kindled"
		| "bashed"
		| "stored"
		| "unleashed"
		| "envenomed"
		| "feathered"
		| "shield-thrown"
		/** A blow of the element a piece resists, blocked with it. */
		| "withstood"
		| "coins"
		/** A foe a set holds in place, and the character taken away from whoever wounded them. */
		| "bound"
		| "escaped"
		| "veiled"
		| "primed"
		| "swift"
		| "flowed"
		| "chilled"
		| "reaped"
		| "slammed"
		| "rooted"
		| "sprouted"
		| "dawned"
		| "doomed"
		| "hunted"
		| "inscribed"
		| "read"
		| "tricked"
		| "tempered"
		| "refreshed"
		| "harvested"
		| "stolen"
		| "registered"
		| "joined"
		| "rival-met"
		| "rival-beaten"
		| "ally-rose"
		| "ally-left"
		| "ally-back"
		| "unveiled"
		| "ally-sent"
		| "ally-ready"
		| "ally-swing"
		| "ally-cast"
		| "ally-dart"
		| "ally-hit"
		| "ally-slam"
		| "ally-leap"
		| "ally-turned"
		| "ally-flash"
		| "ally-step"
		| "ally-appear"
		| "ally-mended"
		| "ally-fell"
		| "notice-board"
		/** The character reads the board in the street. */
		| "street-board"
		| "hired"
		/** Somebody comes along for a request of their own. */
		| "guest-coming"
		| "dismissed"
		| "companion-joined"
		| "companion-spoke"
		| "companion-left"
		| "trust-grew"
		| "companion-signal"
		| "opened-foe"
		| "team-blow"
		| "knelt"
		| "helped-up"
		/** Another adventurer met in a fight, one who thanks the character for it, one brought home hurt, and one the Guild carried. */
		| "other-met"
		| "other-thanked"
		| "other-home"
		| "other-carried";
	/** What is felt on a floor nobody told the character about, for `arrived`. */
	foreboding?: Foreboding;
	/** Whom it is about, for the events of the companions, of a neighbor being taken down, and for those of any ally. */
	who?: PersonId;
	/** What made a companion speak, for `companion-spoke`. */
	moment?: SpokenMoment;
	/** The step their trust reached, for `trust-grew`. */
	trust?: TrustStep;
	/** How a companion parts, for `companion-left`: the trip is done, the character fell, or they were hurt. */
	parting?: "done" | "fell" | "hurt";
	/** The animal to ride it is about. */
	mount?: MountId;
	/** Which ally it is about. */
	ally?: AllyKind;
	/** How far what bursts or lands reaches. */
	radius?: number;
	/** Where an ally that leaps lands. */
	to?: Vector;
	/** The piece of gear that is about to break, or that broke, when it is one of the first three. */
	piece?: GearKind;
	/** Whether a skill made a hit a critical one. */
	isCritical?: boolean;
	/** What the economy brought with a new day, for `morning`. */
	morning?: DayNews;
	/** What the Guild charged for a rescue, and what is still owed for it, for `rescued`. */
	bill?: { coins: number; owed: number };
	/** The rival an event is about: one met or beaten, or the one a fall left below, for `rescued`. */
	rival?: RivalNews;
	/** The request an event is about. */
	request?: Request;
	/** The building whose door stays shut, for `closed`. */
	building?: BuildingId | undefined;
	/** The things a neighbor collects, for `keepsake`, once one more was found. */
	keepsakes?: KeepsakeHunt;
	/** The place somebody opens, for `place-planned` and `place-opened`. */
	opens?: PlaceId;
	/** The veteran that fell, for `veteran-beaten`. */
	veteran?: Veteran;
	/** What neighbors had said, with how each one ended, for `rumor-ended`. */
	tellings?: ReadonlyArray<Telling>;
	/** The coins of a chest without a piece of equipment, for `unlocked`, of a foe in gold, for `coins`, or the ones given in the town. */
	coins?: number;
	/** The floors an event is about, for `spots-known`. */
	floors?: Readonly<{ from: number; to: number }>;
	/** How the trip of somebody being taken to a floor ended before it. */
	end?: EscortEnd;
	/** What the player should hear about their growth, for `growth`. */
	news?: GrowthNews;
	/** Whether a hit that did better or worse than usual still has to say it with a word. */
	isSaid?: boolean;
	/** The element of the heads of Tiamat it is of, from the first to the fifth. */
	color?: number;
	/** The element a piece has resisted, for `withstood`. */
	damage?: MagicDamageType;
	/** The species of a foe that falls, notices the character or yields. */
	species?: FoeSpecies;
	/** What was drunk; missing for whoever drinks to heal without a belt. */
	potion?: PotionKind;
	/** How many healing potions the church or the town gave. */
	potions?: number;
	/** What came off and found no room in the bag, for `dressed`. */
	left?: Item;
	/** How many great finds stay behind, for `arrived` and `left-behind`, or how many of what was asked for there are, for `gathered`. */
	count?: number;
	/** The item an event is about: one that breaks, is picked up or returned, or finds no room in the bag. */
	item?: Item;
}

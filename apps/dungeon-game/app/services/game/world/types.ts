/**
 * The shapes of the world below: its strata, what a room of a floor holds besides its tiles, and what
 * a playthrough remembers of the dungeon and of its story. The engine reads them from each room, and
 * the page draws them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { GuardSpecies } from "../foes/bosses";
import type { NamedDragon } from "../foes/named-dragons";
import type { GuildmateId } from "../guildmates/cast";
import type { Trace } from "../guildmates/others/state";
import type { CandidateId } from "../guildmates/stories";
import type { LordSpecies } from "../lords/kinds";
import type { MountId } from "../mounts/kinds";
import type { DragonColor } from "../styles/dragons/colors";
import type { Equipment, FoeSpecies, GodId, Room, Vector } from "../types";

import type { Enormous } from "./enormous";
import type { HandmadeId } from "./handmade";
import type { Idol } from "./idols";
import type { Oddity } from "./oddities";

/** The strata of floors 1 to 75, each with one rule of its own. */
export const STRATA = ["caves", "forest", "ruins", "forge", "frozen"] as const;

/** One of the strata of floors 1 to 75, which also names its rule. */
export type StratumId = (typeof STRATA)[number];

/** Whose boss guards a floor: that of a stratum, or the one that is only met in the Abyss. */
export type BossRule = StratumId | "abyss";

/**
 * The five styles of each stratum, three floors each, from its first floor to its last. The first one has the
 * name of the stratum and is how it always looked.
 */
export const STYLES_OF = {
	caves: ["caves", "burrow", "catacombs", "mine", "labyrinth"],
	forest: ["forest", "garden", "marsh", "aerie", "loom"],
	ruins: ["ruins", "swamp", "temple", "serpents", "reef"],
	forge: ["forge", "fortress", "rivers", "gate", "bronze"],
	frozen: ["frozen", "castle", "crypt", "mountain", "lair"],
} as const satisfies Record<StratumId, readonly [StratumId, string, string, string, string]>;

/** The style of no stratum: the lair of the dragons, which only the Abyss has. */
export const LAIR_STYLE = "dragons";

/** What three floors in a row are dressed in. */
export type StyleId = (typeof STYLES_OF)[StratumId][number] | typeof LAIR_STYLE;

/** A style besides the five that are how a stratum always looked. */
export type NewStyleId = Exclude<StyleId, StratumId>;

/** The styles still being made, whose floors go on in the style before them. */
export const UNFINISHED: ReadonlyArray<NewStyleId> = [];

/** The styles of a stratum a floor can wear, from its first floors to its last. */
export function wornIn(id: StratumId): StyleId[] {
	let unfinished: ReadonlyArray<StyleId> = UNFINISHED;
	return STYLES_OF[id].filter((style) => !unfinished.includes(style));
}

/** Every style, stratum by stratum from its first floors to its last, and the one of the Abyss. */
export const STYLE_IDS: ReadonlyArray<StyleId> = [...STRATA.flatMap(wornIn), LAIR_STYLE];

/** Every style besides the five that are how a stratum always looked. */
export const NEW_STYLES = [
	...STRATA.flatMap((id) => wornIn(id).slice(1)),
	LAIR_STYLE,
] as ReadonlyArray<NewStyleId>;

/** Fifteen floors in a row, as one of them sees it. */
export interface Stratum {
	/** Counts the strata from 0, the one the first floor is in. */
	index: number;
	/** What it looks like. */
	id: StratumId | "abyss";
	/** The rules that apply in it: its own, or two different ones in the Abyss. */
	rules: ReadonlyArray<StratumId>;
	/** What the three floors around the one asked for are dressed in. */
	style: StyleId;
	/** The color of its dragons, in a lair of them. */
	dragons?: DragonColor;
	/** Its first floor. */
	from: number;
	/** Its last floor, where the city is. */
	to: number;
	/** The strata whose boss has already fallen once, after which others of its kind turn up. */
	fallen: ReadonlyArray<StratumId>;
}

/** What a room is for. */
export type RoomKind =
	/** The room of the stairs up, with nobody in it. */
	| "entrance"
	/** An entrance with a fire to rest by. */
	| "camp"
	/** An entrance with a merchant, someone who repairs, a banker, and the trips. */
	| "safe"
	/** A whole floor without foes. */
	| "city"
	| "combat"
	| "hazard"
	| "nest"
	| "champion"
	| "quiet"
	/** Two screens by two behind a door that only leads there, where a horde gathers. */
	| "hall"
	/** Where a king stands with its own. */
	| "court"
	/** Where the lord of an element waits, behind a door that leads nowhere else. */
	| "sanctuary"
	/** Where Tiamat sleeps, two screens by two under the stairs of Fafnir. */
	| "lair"
	/** The room of the stairs down. */
	| "stairs"
	/** The room of the stairs down, with a boss and its minions before them. */
	| "boss"
	/** The way to the door of the Abyss, on floor 75. */
	| "barricade"
	/** The door of the Abyss, and who guards it. */
	| "threshold";

/**
 * What covers a tile of floor: nothing, water, spikes, undergrowth that hides a foe, spores that poison,
 * and ice or snow, which only look different. Deep water `w` and lava `l` keep everyone on foot out.
 */
export type Ground = "." | "~" | "^" | '"' | "%" | "w" | "l" | "i" | "n";

/** An opening in a side wall that shoots arrows across the room, at foes too. */
export interface ArrowSlit extends Vector {
	/** Where it shoots: 1 to the right, from the left wall; -1 to the left, from the right one. */
	towards: 1 | -1;
	/** Seconds its first arrow waits, so the slits of a room take turns. */
	offset: number;
}

/** Something of the world below that the character can use, or that only stands there. */
export interface WorldFixture extends Vector {
	/** The animal of the ranch, or the one that waits to be calmed. */
	mount?: MountId;
	kind:
		| "merchant"
		| "repairer"
		/** Keeps the character's savings, as the bank of the town does. */
		| "banker"
		/** The Guild of a city, where crystals are handed over and jobs are taken and handed in. */
		| "clerk"
		/** Sells the trip home and the transport to cities already visited. */
		| "carrier"
		/** Where every wound is treated, as often as wanted. */
		| "shelter"
		/** The inn of a city, where the character sleeps until the next morning. */
		| "inn"
		/** An adventurer who fell here, to be searched. */
		| "fallen"
		/** The statue in the square of a city, for whoever stands before it to pray or leave an offering. */
		| "shrine"
		| "grave"
		/** A fragment of the story carved in stone, written on paper, told by someone or left on a barricade. */
		| "carving"
		| "note"
		| "teller"
		| "barricade"
		/** The door of the Abyss while it is shut. */
		| "abyss-door"
		/** The one who went before, before the fight and once back in the town. */
		| "guardian"
		/** An adventurer of the Guild who did not come back: hurt and waiting, or what is left of them. */
		| "lost"
		| "remains"
		/** Something or somebody a person of the town asked the character to find. */
		| "awaited"
		/** What another adventurer left on their way, and one who is hurt and wants to go home. */
		| "trace"
		| "hurt"
		/** One of the things a neighbor collects. */
		| "keepsake"
		/** A scared animal, which lets itself be ridden once the character calms it. */
		| "animal"
		/** An animal at the ranch, to pick the one that comes along. */
		| "grazer"
		/** A place at the tables of the feast; it is used once the character ate. */
		| "feast"
		/** The circle of a sanctuary, which calls its lord; it is used from the touch until the lord is back in it. */
		| "circle"
		/** The sealed door of the lair of Tiamat; it is used once it stands open. */
		| "lair-door";
	/** Which adventurer of the Guild it is, for one who did not come back. */
	who?: CandidateId;
	/** Which adventurer it is about, for a trace or somebody hurt, and what was left. */
	other?: GuildmateId;
	trace?: Trace;
	/** The request that has it here, by its id. */
	request?: string;
	/** Whether that is a thing to take or a person to talk with. */
	holds?: "thing" | "person";
	/** The fragment of the story it holds. */
	fragment?: FragmentId;
	/** Whether it was already searched or emptied. */
	used?: boolean;
}

/** The boss that guards the stairs of a room. */
export interface BossPost extends Vector {
	/** The stratum whose boss it is, or the Abyss for its own. */
	stratum: BossRule;
	/** Whether it is one of the Abyss, stronger and with another color. */
	variant: boolean;
}

/** A building of a floor city, as solid ground the art draws a house on. */
export interface CityBuilding {
	id: "inn" | "store" | "forge" | "bank" | "guild";
	column: number;
	row: number;
	columns: number;
	rows: number;
}

/** What the style of a room laid in it, in the shape its own file gives it. */
export interface LaidDetail {
	style: NewStyleId;
	laid: object;
	/** What was used of it on this trip, by the numbers its style gives its things; a save keeps them. */
	spent: number[];
}

/** The dragons of the Abyss with a den. */
export type DenId = NamedDragon | "fafnir";

/** What a room of the dungeon holds besides its tiles, its foes and its stairs. */
export interface RoomWorld {
	kind: RoomKind;
	stratum: Stratum["id"];
	rules: ReadonlyArray<StratumId>;
	/** What it is dressed in. */
	style: StyleId;
	/** The detail of its style, or null in a room without one. */
	detail: LaidDetail | null;
	/** How much the rules are felt: almost 0 on the first floors, 1 on floor 75, a little more below. */
	harshness: number;
	/** Rows of {@link Ground}, one for each tile of the room; solid tiles have none. */
	ground: string[];
	/** The ground under what a detail covers for a while; missing while nothing does. */
	bed?: string[];
	slits: ArrowSlit[];
	fixtures: WorldFixture[];
	/** Veins of crystal in the far wall, by the middle of each. */
	veins: Vector[];
	/** Whether its doors stay shut while a foe is left in it. */
	shut: boolean;
	boss: BossPost | null;
	/** Where the one who went before stands, while they guard the door. */
	guardian: Vector | null;
	/** The buildings of a city; empty in any other room. */
	buildings: CityBuilding[];
	/** The part of something enormous that shows in it, which is only there to be seen. */
	enormous?: Enormous;
	/** The dragon whose den it is, which has a look of its own on any floor. */
	den?: DenId;
	/** Whether the room has big scenery of its own, so nothing else decorates it. */
	adorned?: true;
	/** The one little thing in it that is not as it should be, which is only a drawing. */
	oddity?: Oddity;
	/** The statues of the gods that stand in the place of some of its pillars, which are only there to be seen. */
	idols?: ReadonlyArray<Idol>;
	/** Which of the rooms made by hand it is; missing in one the seed made. */
	handmade?: HandmadeId;
}

/** A room of the dungeon with what its world holds. */
export interface WorldRoom extends Room {
	world: RoomWorld;
}

/** A group of foes that waits together, and the first floor it is met on. */
export interface Party {
	from: number;
	species: ReadonlyArray<FoeSpecies>;
	/** The stratum whose boss has to have fallen once before it turns up. */
	after?: StratumId;
	/** The color of the lair it lives in; missing for one that lives in all of them. */
	dragons?: DragonColor;
}

/** Who lives in the dungeon, which the generator asks to fill its rooms. */
export interface Cast {
	/** The groups that can wait on a floor of a stratum, from the first ones met to the last. */
	partiesOf(stratum: Stratum, floor: number): ReadonlyArray<Party>;
	/** Everyone in a nest; several groups together when missing. */
	nestOf?(stratum: Stratum, floor: number, random: SeededRandom): ReadonlyArray<FoeSpecies>;
	/** Who can be a champion, the first of them; the first of a group when missing. */
	championOf?(stratum: Stratum, floor: number, random: SeededRandom): ReadonlyArray<FoeSpecies>;
	/** The boss of a stratum and then its minions; a group of the floor when missing. */
	bossPartyOf?(stratum: BossRule): ReadonlyArray<FoeSpecies>;
	/** The ground a species waits on when the room has it. */
	habitatOf?(species: FoeSpecies): Ground;
}

/** What remains of a hardcore character, for later playthroughs on the same seed. */
export interface Grave extends Vector {
	seed: number;
	/** The playthrough that ended there, which can never be opened again. */
	run: string;
	floor: number;
	room: number;
	god: GodId | null;
	/** The day they fell. */
	day: number;
	/** What was left with them, or null once it was taken or when they had nothing. */
	item: Equipment | null;
}

/** Every hardcore playthrough that ended in this browser. */
export interface Cemetery {
	/** The last grave of each seed. */
	graves: Grave[];
	/** The playthroughs that can never be opened again. */
	ended: string[];
}

/** The help of a city's god, until the character is back home. */
export interface Blessing {
	god: GodId;
}

/** What a playthrough remembers of the dungeon. */
export interface WorldProgress {
	/**
	 * The deepest floor seen while the whole dungeon was caves, whose rooms stay as they were. Null in a
	 * save from that time, until `settleWorld` reads it from the playthrough.
	 */
	charted: number | null;
	/**
	 * The deepest floor known while every room was a rectangle of one screen, whose rooms stay that way. The ones
	 * under it have rooms of every shape and size. Null in a save from that time, until `settleWorld` reads it.
	 */
	squared: number | null;
	/**
	 * The deepest floor known while every hall was under a safe zone, which keeps its own there. Null in a save from
	 * that time, until `settleWorld` reads it.
	 */
	hung: number | null;
	/**
	 * The deepest floor known while every branch was a dead end and every room was made by chance, which stays that
	 * way. Null in a save from that time, until `settleWorld` reads it.
	 */
	branched: number | null;
	/** Names this playthrough among the ones that ended. */
	run: string;
	/** Whether the character has only one life. */
	hardcore: boolean;
	/** Whether that life ended. */
	over: boolean;
	/**
	 * How many of the gods, from the first, the churches below choose from: the ones there were when the
	 * playthrough began, so no church changes its god.
	 */
	gods: number;
	/** The rooms walked on every trip so far, by floor, which the map goes on showing. */
	maps: { floor: number; rooms: number[] }[];
	/** The floor cities visited. */
	cities: number[];
	blessing: Blessing | null;
	/** The day each boss last fell, by floor. */
	bosses: { floor: number; day: number }[];
	/** The bosses that already left their trophy, which each does once. */
	trophies: GuardSpecies[];
	/** Every lord of an element that fell, with its floor and the day it last did there. */
	lords: { lord: LordSpecies; floor: number; day: number }[];
	/** The day Tiamat last fell and how many times she has, or null before the first. */
	tiamat: { day: number; times: number } | null;
	/** The grave of an earlier character on this seed. */
	grave: Grave | null;
	story: StoryProgress;
}

/** How far the story has been heard. */
export interface StoryProgress {
	fragments: FragmentId[];
	/** What the Guild has told, in order. */
	truths: TruthId[];
	/** The one who went before: never met, met but not beaten, or back in the city. */
	guardian: "unmet" | "met" | "home";
	/** The day the door of the Abyss opened, or null while it is shut. */
	opened: number | null;
	/** How many times they were visited in the city, which picks what they say next. */
	visits: number;
}

/** The fragments of the story, in the order of their depth. */
export const FRAGMENTS = [
	"legend-1",
	"legend-2",
	"legend-3",
	"carving-1",
	"carving-2",
	"carving-3",
	"carving-4",
	"trick-1",
	"trick-2",
	"trick-3",
	"trick-4",
	"trick-5",
	"trick-6",
	"friend-1",
	"friend-2",
	"friend-3",
	"friend-4",
	"friend-5",
	"friend-6",
	"worry-1",
	"worry-2",
	"worry-3",
	"worry-4",
	"worry-5",
	"worry-6",
	"plea-1",
	"plea-2",
	"plea-3",
	"plea-4",
	"plea-5",
	"plea-6",
] as const;

/** A fragment of the story. */
export type FragmentId = (typeof FRAGMENTS)[number];

/** What the Guild knows or suspects, in the order it tells it. */
export const TRUTHS = [
	"hearts",
	"defenders",
	"depth",
	"dreams",
	"outbreaks",
	"calm",
	"armed",
	"sleeper",
] as const;

/** Something the Guild tells once it trusts the character. */
export type TruthId = (typeof TRUTHS)[number];

/**
 * The house at No. 9 Fennel Lane as data: who lives there, its rooms and where each sits in
 * the drawing, the logbook of what changed, the note pinned to the door and the guestbook.
 * Every page reads these, so a room's name, colour and place are decided once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The house's rooms, in the order the plan and the navigation walk them. */
export type RoomSlug = "porch" | "study" | "workshop" | "garden" | "kitchen" | "gallery" | "attic";

/** One room: what it keeps, where it sits, and the hue its pages are lit by. */
export interface Room {
	slug: RoomSlug;
	name: string;
	/** The one-word name written on the drawing, short enough for a phone. */
	label: string;
	/** Where the room is, the way an architect's schedule would put it. */
	floor: string;
	/** What is kept there, as a short phrase for the schedule of rooms. */
	holds: string;
	/** A sentence in the owner's voice that opens the room's page. */
	welcome: string;
	/** The oklch hue the room's walls, accents and lamp are mixed from. */
	hue: number;
}

/** Who lives at the house, as the porch and the footer introduce her. */
export const OWNER = {
	name: "Odile Brannock",
	short: "Odile",
	line: "Writer, weekend programmer, apprentice bookbinder and Tuesday baker.",
	email: "odile@fennel-lane.example",
} as const;

/** Every room, in walking order: in at the porch, up the stairs, out to the garden. */
export const ROOMS: readonly Room[] = [
	{
		slug: "porch",
		name: "Front Porch",
		label: "Porch",
		floor: "Ground floor, by the door",
		holds: "Who lives here, what she is up to now, and the guestbook",
		welcome:
			"Wipe your feet, or don't. This is where I say hello, keep a note of what I'm up to, and leave a book for you to sign.",
		hue: 38,
	},
	{
		slug: "study",
		name: "Study",
		label: "Study",
		floor: "First floor, front",
		holds: "Essays and long writing, shelved by topic",
		welcome:
			"The long writing lives up here, shelved by what it is about rather than when I wrote it. Pull anything down.",
		hue: 160,
	},
	{
		slug: "gallery",
		name: "Gallery",
		label: "Gallery",
		floor: "First floor, back",
		holds: "Photographs, hung in albums",
		welcome:
			"The landing at the top of the stairs turned into a gallery when the walls ran out of room downstairs. Each album is one walk, one season or one window.",
		hue: 275,
	},
	{
		slug: "kitchen",
		name: "Kitchen",
		label: "Kitchen",
		floor: "Ground floor, back",
		holds: "Recipes from the card box, by season",
		welcome:
			"The warmest room in the house. These are the cards from the tin by the stove, splattered and annotated, sorted by when they are worth making.",
		hue: 70,
	},
	{
		slug: "workshop",
		name: "Workshop",
		label: "Workshop",
		floor: "The shed at the end of the garden",
		holds: "Software and things I build, by how finished they are",
		welcome:
			"Everything I make with a keyboard or a bone folder ends up on this bench at some point. Some of it gets used every day. Some of it is waiting for me to remember why I started.",
		hue: 235,
	},
	{
		slug: "garden",
		name: "Garden",
		label: "Garden",
		floor: "Outside, south-facing",
		holds: "Notes that are still growing, linked to each other",
		welcome:
			"Half-formed ideas go in the ground here and get tended when I learn something. Nothing is finished; some of it is evergreen.",
		hue: 128,
	},
	{
		slug: "attic",
		name: "Attic",
		label: "Attic",
		floor: "Under the roof",
		holds: "Archives, old websites and abandoned projects",
		welcome:
			"Mind your head. Everything I made before this house, and everything I stopped making, is boxed up here with a label in my handwriting.",
		hue: 18,
	},
];

/**
 * Finds a room by its slug.
 *
 * @returns The room; every slug the type allows names one.
 */
export function room(slug: RoomSlug): Room {
	return ROOMS.find((entry) => entry.slug === slug) ?? ROOMS[0]!;
}

/** One line in the house's logbook: what changed, in which room, and where it now is. */
export interface Change {
	date: string;
	room: RoomSlug;
	/** The verb the logbook files it under: planted, tended, shelved, hung… */
	verb: string;
	/** What changed, as the object of the verb. */
	what: string;
	/** The page under the site the change can be seen on. */
	page: string;
}

/** The logbook, newest first; the home shows the top few and `changes` shows it all. */
export const CHANGES: readonly Change[] = [
	{
		date: "2026-11-27",
		room: "garden",
		verb: "Tended",
		what: "Starter hydration is a dial, not a rule",
		page: "garden/levain-hydration",
	},
	{
		date: "2026-11-24",
		room: "porch",
		verb: "Repainted",
		what: "the note on the door, for late November",
		page: "porch/now",
	},
	{
		date: "2026-11-19",
		room: "study",
		verb: "Shelved",
		what: "What sewing signatures taught me about pagination",
		page: "study/on-sewing-signatures",
	},
	{
		date: "2026-11-12",
		room: "workshop",
		verb: "Logged",
		what: "a second week of the Proofing Box holding 26°C",
		page: "workshop/proofing-box",
	},
	{
		date: "2026-11-02",
		room: "kitchen",
		verb: "Filed",
		what: "Fennel and white bean soup, for the cold months",
		page: "kitchen/fennel-and-white-bean-soup",
	},
	{
		date: "2026-10-28",
		room: "gallery",
		verb: "Hung",
		what: "The allotment year, twelve months on one plot",
		page: "gallery/the-allotment-year",
	},
	{
		date: "2026-10-21",
		room: "garden",
		verb: "Planted",
		what: "Portuguese verbs that change their stem",
		page: "garden/portuguese-verbs",
	},
	{
		date: "2026-10-09",
		room: "attic",
		verb: "Carried up",
		what: "Marginalia, the browser extension I stopped building",
		page: "attic/2019-unfinished",
	},
	{
		date: "2026-09-30",
		room: "study",
		verb: "Shelved",
		what: "Software that waits for you",
		page: "study/software-that-waits",
	},
	{
		date: "2026-09-14",
		room: "workshop",
		verb: "Started",
		what: "the Proofing Box, a shoebox that keeps dough warm",
		page: "workshop/proofing-box",
	},
	{
		date: "2026-08-30",
		room: "kitchen",
		verb: "Filed",
		what: "Quick-pickled fennel, for the glut",
		page: "kitchen/quick-pickled-fennel",
	},
	{
		date: "2026-08-12",
		room: "garden",
		verb: "Promoted",
		what: "A signature is a folded unit of pages, to evergreen",
		page: "garden/signatures",
	},
	{
		date: "2026-07-26",
		room: "gallery",
		verb: "Hung",
		what: "From the kitchen window",
		page: "gallery/kitchen-window",
	},
	{
		date: "2026-06-02",
		room: "porch",
		verb: "Built",
		what: "the porch, and opened the front door",
		page: "porch",
	},
];

/** One heading on the note pinned to the door, with what is under it. */
export interface NowEntry {
	heading: string;
	lines: readonly string[];
}

/** When the note on the door was last rewritten. */
export const NOW_UPDATED = "2026-11-24";

/** The note on the door: what I'm doing, reading, learning and baking at the moment. */
export const NOW: readonly NowEntry[] = [
	{
		heading: "Making",
		lines: [
			"A case-bound notebook for my niece, in a mustard book cloth that was a mistake and is now my favourite thing.",
			"The Proofing Box, which has kept dough at 26°C for two weeks without cooking it once.",
		],
	},
	{
		heading: "Learning",
		lines: [
			"Portuguese, forty minutes a morning, mostly verbs that refuse to behave.",
			"How to pare leather without going through it. I have gone through it four times.",
		],
	},
	{
		heading: "Reading",
		lines: [
			"A secondhand manual of hand bookbinding from 1962, annotated by at least two previous owners.",
			"Whatever my neighbour leaves on the wall between our gardens.",
		],
	},
	{
		heading: "In the kitchen",
		lines: ["The Tuesday loaf, now at 78% hydration. The fennel soup, twice a week until March."],
	},
	{
		heading: "Not doing",
		lines: ["Starting a newsletter. Every time I think about it I write a garden note instead."],
	},
];

/** One signature in the guestbook. */
export interface GuestbookEntry {
	name: string;
	from: string;
	date: string;
	message: string;
}

/** The guestbook as it stood when the demo was drawn, newest first. */
export const GUESTBOOK: readonly GuestbookEntry[] = [
	{
		name: "Pell",
		from: "two doors down",
		date: "2026-11-21",
		message:
			"Found your site through the seed swap sheet. The fennel soup is now also a fixture at No. 5. Thank you for the cards.",
	},
	{
		name: "Ana Quiroga",
		from: "a bindery in the north",
		date: "2026-11-08",
		message:
			"Your note on grain direction is the clearest I've read. Long stitch next? I will trade you a bone folder for the essay.",
	},
	{
		name: "Theo",
		from: "the small web",
		date: "2026-10-30",
		message: "I spent twenty minutes turning the lights on and off. Lovely house. Wiped my feet.",
	},
	{
		name: "Marguerite L.",
		from: "a narrowboat, currently stationary",
		date: "2026-10-12",
		message:
			"Quire saved my zine. Printed, folded, sewn in an afternoon. The imposition preview is genius.",
	},
	{
		name: "R. Okonjo",
		from: "the allotments",
		date: "2026-09-19",
		message: "That's my shed in photo four. Please tell people it is usually tidier.",
	},
];

/**
 * Formats an ISO date for print, in the house's own long style.
 *
 * @example longDate("2026-11-24") // "24 November 2026"
 */
export function longDate(iso: string): string {
	return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
}

/**
 * Formats an ISO date as day and short month, for ledgers and labels.
 *
 * @example shortDate("2026-11-24") // "24 Nov"
 */
export function shortDate(iso: string): string {
	return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		timeZone: "UTC",
	});
}
